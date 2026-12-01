import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import {
  Module,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Req,
  Res,
  UseInterceptors,
  UploadedFile,
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ParseUUIDPipe,
  Catch,
  ArgumentsHost,
  ExceptionFilter,
  HttpException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  PrismaClient,
  Prisma,
  Role,
  ContractStage,
  PropertyStatus,
  Category,
  DealType,
} from "@prisma/client";
import type { Request, Response } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { hash, compare } from "bcryptjs";
import jwt from "jsonwebtoken";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { randomUUID } from "node:crypto";
import * as D from "./dto";
import { scoreMatch } from "./matching";
const db = new PrismaClient();
const safeUser = {
  id: true,
  name: true,
  email: true,
  role: true,
  officeId: true,
};
type Actor = { id: string; officeId: string; name: string; role: Role };
type AuthRequest = Request & { actor: Actor };
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32)
  throw new Error("JWT_SECRET must contain at least 32 characters");
if (process.env.NODE_ENV === "production" && !process.env.WEB_ORIGIN)
  throw new Error("WEB_ORIGIN is required");
const tokenSecret = secret as string;
const secure =
  process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production";
const cookieOptions = {
  httpOnly: true,
  secure,
  sameSite: "lax" as const,
  path: "/",
  maxAge: 8 * 60 * 60 * 1000,
};
function session(res: Response, u: Actor) {
  res.clearCookie("rk_representative", { ...cookieOptions, maxAge: undefined });
  res.cookie(
    "rk_session",
    jwt.sign({ sub: u.id }, tokenSecret, {
      expiresIn: "8h",
      issuer: "room-keeper",
      audience: "room-web",
    }),
    cookieOptions,
  );
}
function writeAccess(req: AuthRequest) {
  if (req.actor.role === "INTERN")
    throw new ForbiddenException("인턴은 조회 권한만 있습니다.");
}
function master(req: AuthRequest) {
  if (req.actor.role !== "MASTER")
    throw new ForbiddenException("마스터 권한이 필요합니다.");
}
function representative(req: AuthRequest) {
  master(req);
  try {
    const payload = jwt.verify(
      req.cookies?.rk_representative || "",
      tokenSecret,
      {
        issuer: "room-keeper",
        audience: "room-representative",
      },
    ) as jwt.JwtPayload;
    if (payload.sub !== req.actor.id || payload.officeId !== req.actor.officeId)
      throw new Error();
  } catch {
    throw new ForbiddenException("대표 추가 인증이 필요합니다.");
  }
}
async function assignee(officeId: string, id: string) {
  if (!(await db.user.findFirst({ where: { id, officeId } })))
    throw new BadRequestException("같은 사무실의 담당자만 배정할 수 있습니다.");
}
async function property(req: AuthRequest, id: string) {
  const row = await db.property.findFirst({
    where: { id, officeId: req.actor.officeId },
  });
  if (!row) throw new NotFoundException("매물을 찾을 수 없습니다.");
  return row;
}
async function customer(req: AuthRequest, id: string) {
  const row = await db.customer.findFirst({
    where: { id, officeId: req.actor.officeId },
    include: { notes: { orderBy: { createdAt: "desc" } } },
  });
  if (!row) throw new NotFoundException("고객을 찾을 수 없습니다.");
  return row;
}
async function contract(req: AuthRequest, id: string) {
  const row = await db.contract.findFirst({
    where: { id, officeId: req.actor.officeId },
    include: {
      property: true,
      customer: true,
      histories: { orderBy: { createdAt: "desc" } },
      documents: {
        select: { id: true, originalName: true, size: true, createdAt: true },
      },
    },
  });
  if (!row) throw new NotFoundException("계약을 찾을 수 없습니다.");
  return row;
}
@Injectable()
class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.headers.origin;
      if (
        origin &&
        origin !== (process.env.WEB_ORIGIN || "http://localhost:3000")
      )
        throw new ForbiddenException("허용되지 않은 Origin");
    }
    if (
      ["/api/health", "/api/auth/login", "/api/auth/register"].includes(
        req.path,
      )
    )
      return true;
    try {
      const payload = jwt.verify(req.cookies?.rk_session || "", tokenSecret, {
        issuer: "room-keeper",
        audience: "room-web",
      }) as jwt.JwtPayload;
      const u = await db.user.findUnique({
        where: { id: payload.sub },
        select: safeUser,
      });
      if (!u) throw new UnauthorizedException();
      req.actor = u;
      return true;
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError ||
        e instanceof Prisma.PrismaClientInitializationError
      )
        throw new ServiceUnavailableException("데이터베이스 연결 오류");
      throw new UnauthorizedException("로그인이 필요합니다.");
    }
  }
}
@Catch()
class Errors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (error instanceof HttpException) {
      res.status(error.getStatus()).json(error.getResponse());
      return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const status =
        error.code === "P2002" ? 409 : error.code === "P2025" ? 404 : 400;
      res.status(status).json({
        statusCode: status,
        message:
          status === 409
            ? "이미 등록되었거나 동시에 변경된 데이터입니다."
            : "데이터 제약 조건을 확인하세요.",
      });
      return;
    }
    console.error(error);
    res
      .status(500)
      .json({ statusCode: 500, message: "서버 오류가 발생했습니다." });
  }
}
@Controller("api")
class ApiController {
  @Get("health") async health() {
    await db.$queryRaw`SELECT 1`;
    return { status: "ok" };
  }
  @Post("auth/register") async register(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const d = D.parse(D.RegisterDto, raw);
    const passwordHash = await hash(d.password, 12);
    const office = await db.office.create({
      data: {
        name: d.officeName,
        users: {
          create: {
            name: d.name,
            email: d.email.toLowerCase(),
            passwordHash,
            role: "MASTER",
          },
        },
      },
      include: { users: { select: safeUser } },
    });
    session(res, office.users[0]);
    return office.users[0];
  }
  @Post("auth/login") async login(
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const d = D.parse(D.LoginDto, raw);
    const u = await db.user.findUnique({
      where: { email: d.email.toLowerCase() },
    });
    if (!u || !(await compare(d.password, u.passwordHash)))
      throw new UnauthorizedException("이메일 또는 비밀번호를 확인하세요.");
    session(res, u);
    const { passwordHash, ...user } = u;
    return user;
  }
  @Post("auth/logout") logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie("rk_representative", {
      ...cookieOptions,
      maxAge: undefined,
    });
    res.clearCookie("rk_session", { ...cookieOptions, maxAge: undefined });
    return { ok: true };
  }
  @Get("auth/me") async me(@Req() req: AuthRequest) {
    const user = await db.user.findUnique({
      where: { id: req.actor.id },
      select: { ...safeUser, office: { select: { name: true } } },
    });
    let representativeVerified = false;
    try {
      representative(req);
      representativeVerified = true;
    } catch {
      /* Normal office session. */
    }
    return { ...user, representativeVerified };
  }
  @Get("auth/representative") representativeStatus(@Req() req: AuthRequest) {
    try {
      representative(req);
      return { verified: true };
    } catch {
      return { verified: false };
    }
  }
  @Post("auth/representative") async verifyRepresentative(
    @Req() req: AuthRequest,
    @Body() raw: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    master(req);
    const d = D.parse(D.RepresentativeDto, raw);
    const u = await db.user.findUniqueOrThrow({ where: { id: req.actor.id } });
    if (!(await compare(d.password, u.passwordHash)))
      throw new UnauthorizedException("대표 비밀번호를 확인하세요.");
    res.cookie(
      "rk_representative",
      jwt.sign({ sub: u.id, officeId: u.officeId }, tokenSecret, {
        expiresIn: "15m",
        issuer: "room-keeper",
        audience: "room-representative",
      }),
      { ...cookieOptions, maxAge: 15 * 60 * 1000 },
    );
    return { verified: true };
  }
  @Delete("auth/representative") lockRepresentative(
    @Res({ passthrough: true }) res: Response,
  ) {
    res.clearCookie("rk_representative", {
      ...cookieOptions,
      maxAge: undefined,
    });
    return { verified: false };
  }
  @Get("dashboard") async dashboard(@Req() req: AuthRequest) {
    const officeId = req.actor.officeId;
    const start = new Date(
      new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }) +
        "T00:00:00+09:00",
    );
    const end = new Date(+start + 86400000);
    const [
      recentProperties,
      stages,
      tasks,
      totalProperties,
      totalCustomers,
      schedules,
      vacantProperties,
    ] = await Promise.all([
      db.property.findMany({
        where: { officeId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      db.contract.groupBy({ by: ["stage"], where: { officeId }, _count: true }),
      db.task.findMany({
        where: {
          officeId,
          assigneeId: req.actor.id,
          dueAt: { gte: start, lt: end },
        },
        orderBy: { dueAt: "asc" },
      }),
      db.property.count({ where: { officeId } }),
      db.customer.count({ where: { officeId } }),
      db.schedule.findMany({
        where: { officeId, startsAt: { gte: start, lt: end } },
        orderBy: { startsAt: "asc" },
      }),
      db.property.count({ where: { officeId, status: "VACANT" } }),
    ]);
    return {
      recentProperties,
      stages,
      tasks,
      totalProperties,
      totalCustomers,
      schedules,
      vacantProperties,
    };
  }
  @Get("properties/map") async map(
    @Req() req: AuthRequest,
    @Query() raw: unknown,
  ) {
    const q = D.parse(D.MapDto, raw);
    if (q.sw_lat > q.ne_lat || q.sw_lng > q.ne_lng)
      throw new BadRequestException("남서/북동 좌표 순서가 잘못되었습니다.");
    const where = {
      officeId: req.actor.officeId,
      latitude: { gte: q.sw_lat, lte: q.ne_lat },
      longitude: { gte: q.sw_lng, lte: q.ne_lng },
      ...(q.category ? { category: q.category } : {}),
    };
    const [items, total] = await Promise.all([
      db.property.findMany({ where, take: 500, orderBy: { id: "asc" } }),
      db.property.count({ where }),
    ]);
    return { items, total, truncated: total > 500 };
  }
  @Get("properties/building") async buildingPassword(
    @Req() req: AuthRequest,
    @Query("key") key?: string,
    @Query("address") address?: string,
  ) {
    if (!key || key.length > 300)
      throw new BadRequestException("건물 식별값을 확인하세요.");
    const row = await db.property.findFirst({
      where: {
        officeId: req.actor.officeId,
        OR: [{ buildingKey: key }, ...(address ? [{ address }] : [])],
      },
      select: { commonPassword: true },
    });
    return { commonPassword: row?.commonPassword };
  }
  @Get("properties") async properties(
    @Req() req: AuthRequest,
    @Query("q") q?: string,
    @Query("category") category?: string,
    @Query("page") rawPage?: string,
    @Query("status") status?: string,
    @Query("region") region?: string,
    @Query("dealType") dealType?: string,
  ) {
    if (dealType && !Object.values(DealType).includes(dealType as DealType))
      throw new BadRequestException("잘못된 거래 유형");
    if (category && !Object.values(Category).includes(category as Category))
      throw new BadRequestException("잘못된 매물 유형");
    if (
      status &&
      !Object.values(PropertyStatus).includes(status as PropertyStatus)
    )
      throw new BadRequestException("잘못된 매물 상태");
    const page = Number(rawPage || 1);
    if (!Number.isInteger(page) || page < 1 || page > 10000)
      throw new BadRequestException("잘못된 페이지");
    const where: Prisma.PropertyWhereInput = {
      officeId: req.actor.officeId,
      ...(status ? { status: status as PropertyStatus } : {}),
      ...(region ? { region: { startsWith: region } } : {}),
      ...(dealType ? { dealType: dealType as DealType } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { address: { contains: q, mode: "insensitive" } },
              { region: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(category ? { category: category as Category } : {}),
    };
    const [items, total] = await Promise.all([
      db.property.findMany({
        where,
        orderBy: [{ region: "asc" }, { createdAt: "desc" }],
        skip: (page - 1) * 50,
        take: 50,
        include: { assignee: { select: { name: true } } },
      }),
      db.property.count({ where }),
    ]);
    return { items, total, page, pageSize: 50 };
  }
  @Post("properties") async createProperty(
    @Req() req: AuthRequest,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.PropertyDto, raw);
    const assigneeId = d.assigneeId || req.actor.id;
    if (assigneeId !== req.actor.id) master(req);
    await assignee(req.actor.officeId, assigneeId);
    return this.saveProperty(req, d, assigneeId);
  }
  private async saveProperty(
    req: AuthRequest,
    d: D.PropertyDto,
    assigneeId: string,
    id?: string,
  ) {
    if (d.listedByTenant && !d.expiryDate)
      throw new BadRequestException(
        "임차인 중도 퇴실은 만기 날짜가 필요합니다.",
      );
    if (d.contractArea != null && d.contractArea < d.area)
      throw new BadRequestException("계약 면적은 전용 면적 이상이어야 합니다.");
    const buildingKey = d.buildingKey || d.address.trim().replace(/\s+/g, " ");
    const previous = id
      ? await db.property.findUnique({ where: { id } })
      : null;
    let coordinates:
      | { latitude: number | null; longitude: number | null }
      | Record<string, never> = {};
    if (!previous || previous.address !== d.address) {
      coordinates = {
        latitude: d.latitude ?? null,
        longitude: d.longitude ?? null,
      };
      const key = process.env.KAKAO_REST_API_KEY;
      if (key) {
        try {
          const response = await fetch(
            "https://dapi.kakao.com/v2/local/search/address.json?query=" +
              encodeURIComponent(d.address),
            {
              headers: { Authorization: `KakaoAK ${key}` },
              signal: AbortSignal.timeout(5000),
            },
          );
          if (response.ok) {
            const result = (await response.json()) as {
              documents: { x: string; y: string }[];
            };
            const point = result.documents[0];
            if (
              point &&
              Number.isFinite(Number(point.x)) &&
              Number.isFinite(Number(point.y))
            )
              coordinates = {
                latitude: Number(point.y),
                longitude: Number(point.x),
              };
          }
        } catch {
          /* A temporary map outage must not prevent registration. */
        }
      }
    }
    return db.$transaction(async (tx) => {
      // Serialize building password changes within an office, including first inserts.
      await tx.$queryRaw`SELECT id FROM "Office" WHERE id = ${req.actor.officeId}::uuid FOR UPDATE`;
      const existing = await tx.property.findFirst({
        where: {
          officeId: req.actor.officeId,
          OR: [{ buildingKey }, { address: d.address }],
        },
        orderBy: { createdAt: "asc" },
      });
      const commonPassword =
        d.commonPassword === undefined
          ? existing?.commonPassword || ""
          : d.commonPassword;
      const data = {
        ...d,
        ...coordinates,
        buildingKey,
        commonPassword,
        assigneeId,
        officeId: req.actor.officeId,
        expiryDate: d.listedByTenant ? d.expiryDate : null,
        insuranceLimit: d.dealType === "JEONSE" ? d.insuranceLimit : null,
      };
      await tx.property.updateMany({
        where: {
          officeId: req.actor.officeId,
          OR: [{ buildingKey }, { address: d.address }],
        },
        data: { commonPassword, buildingKey },
      });
      return id
        ? tx.property.update({ where: { id }, data })
        : tx.property.create({ data });
    });
  }
  @Patch("properties/:id") async updateProperty(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const current = await property(req, id);
    const d = D.parse(D.PropertyDto, raw);
    const assigneeId = d.assigneeId || current.assigneeId;
    if (assigneeId !== current.assigneeId) master(req);
    await assignee(req.actor.officeId, assigneeId);
    return this.saveProperty(req, d, assigneeId, id);
  }
  @Get("properties/:id") getProperty(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return property(req, id);
  }
  @Patch("properties/:id/status") async status(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.PropertyStatusDto, raw);
    await property(req, id);
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Property" WHERE id = ${id}::uuid FOR UPDATE`;
      if (
        await tx.contract.count({
          where: { propertyId: id, stage: { not: "COMPLETED" } },
        })
      )
        throw new ConflictException(
          "진행 중인 계약이 있는 매물은 계약 단계에서 변경하세요.",
        );
      return tx.property.update({ where: { id }, data: d });
    });
  }
  @Patch("properties/:id/assignee") async assignProperty(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    master(req);
    const d = D.parse(D.AssignmentDto, raw);
    await property(req, id);
    await assignee(req.actor.officeId, d.assigneeId);
    return db.property.update({ where: { id }, data: d });
  }
  @Get("customers") customers(@Req() req: AuthRequest) {
    return db.customer.findMany({
      where: { officeId: req.actor.officeId },
      include: {
        assignee: { select: { name: true } },
        notes: { orderBy: { createdAt: "desc" }, take: 3 },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }
  @Post("customers") async createCustomer(
    @Req() req: AuthRequest,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.CustomerDto, raw);
    if (
      (d.budgetMin != null &&
        d.budgetMax != null &&
        d.budgetMin > d.budgetMax) ||
      (d.areaMin != null && d.areaMax != null && d.areaMin > d.areaMax)
    )
      throw new BadRequestException("조건의 최소값과 최대값을 확인하세요.");
    const assigneeId = d.assigneeId || req.actor.id;
    if (assigneeId !== req.actor.id) master(req);
    await assignee(req.actor.officeId, assigneeId);
    return db.customer.create({
      data: { ...d, officeId: req.actor.officeId, assigneeId },
    });
  }
  @Get("customers/:id") getCustomer(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return customer(req, id);
  }
  @Patch("customers/:id/assignee") async assignCustomer(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    master(req);
    const d = D.parse(D.AssignmentDto, raw);
    await customer(req, id);
    await assignee(req.actor.officeId, d.assigneeId);
    return db.customer.update({ where: { id }, data: d });
  }
  @Post("customers/:id/notes") async note(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.NoteDto, raw);
    await customer(req, id);
    return db.consultation.create({
      data: { customerId: id, content: d.content, authorName: req.actor.name },
    });
  }
  @Get("matching/customer/:id") async matching(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const c = await customer(req, id);
    if (!["TENANT", "BUYER"].includes(c.type))
      throw new BadRequestException("임차인·매수인 고객만 매칭할 수 있습니다.");
    const items = await db.property.findMany({
      where: {
        officeId: req.actor.officeId,
        status: "VACANT",
        ...(c.dealType ? { dealType: c.dealType } : {}),
      },
    });
    const ranked = items
      .map((p) => ({ property: p, ...scoreMatch(c, p) }))
      .sort(
        (a, b) =>
          b.score - a.score || a.property.id.localeCompare(b.property.id),
      );
    return { customerId: id, total: ranked.length, items: ranked.slice(0, 50) };
  }
  @Get("schedules") async schedules(
    @Req() req: AuthRequest,
    @Query("start") start?: string,
    @Query("end") end?: string,
  ) {
    const from = start ? new Date(start) : new Date(Date.now() - 31 * 86400000),
      to = end ? new Date(end) : new Date(Date.now() + 366 * 86400000);
    if (
      !Number.isFinite(+from) ||
      !Number.isFinite(+to) ||
      to <= from ||
      +to - +from > 400 * 86400000
    )
      throw new BadRequestException("조회 기간은 최대 400일입니다.");
    return db.schedule.findMany({
      where: {
        officeId: req.actor.officeId,
        startsAt: { lt: to },
        endsAt: { gte: from },
      },
      orderBy: { startsAt: "asc" },
      take: 1000,
    });
  }
  @Post("schedules") async createSchedule(
    @Req() req: AuthRequest,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.ScheduleDto, raw);
    if (new Date(d.endsAt) <= new Date(d.startsAt))
      throw new BadRequestException("종료 시간은 시작 시간 이후여야 합니다.");
    const assigneeId = d.assigneeId || req.actor.id;
    if (assigneeId !== req.actor.id) master(req);
    await assignee(req.actor.officeId, assigneeId);
    return db.schedule.create({
      data: { ...d, assigneeId, officeId: req.actor.officeId },
    });
  }
  @Delete("schedules/:id") async deleteSchedule(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    writeAccess(req);
    const r = await db.schedule.deleteMany({
      where: { id, officeId: req.actor.officeId },
    });
    if (!r.count) throw new NotFoundException();
    return { ok: true };
  }
  @Post("tasks") createTask(@Req() req: AuthRequest, @Body() raw: unknown) {
    const d = D.parse(D.TaskDto, raw);
    return db.task.create({
      data: { ...d, officeId: req.actor.officeId, assigneeId: req.actor.id },
    });
  }
  @Patch("tasks/:id") async task(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    const d = D.parse(D.TaskUpdateDto, raw);
    const r = await db.task.updateMany({
      where: { id, officeId: req.actor.officeId, assigneeId: req.actor.id },
      data: d,
    });
    if (!r.count) throw new NotFoundException();
    return { ok: true };
  }
  @Get("contracts") contracts(@Req() req: AuthRequest) {
    return db.contract.findMany({
      where: { officeId: req.actor.officeId },
      include: {
        property: true,
        customer: true,
        documents: { select: { id: true, originalName: true, size: true } },
        histories: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }
  @Post("contracts") async createContract(
    @Req() req: AuthRequest,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.ContractDto, raw);
    await property(req, d.propertyId);
    await customer(req, d.customerId);
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Property" WHERE id = ${d.propertyId}::uuid FOR UPDATE`;
      const p = await tx.property.findUniqueOrThrow({
        where: { id: d.propertyId },
      });
      if (p.status !== "VACANT")
        throw new ConflictException("공실 매물만 계약할 수 있습니다.");
      const c = await tx.contract.create({
        data: {
          ...d,
          insuranceLimit:
            p.dealType === "JEONSE"
              ? (d.insuranceLimit ?? p.insuranceLimit)
              : null,
          officeId: req.actor.officeId,
          histories: {
            create: { toStage: "PRELIMINARY", actorName: req.actor.name },
          },
        },
      });
      await tx.property.update({
        where: { id: d.propertyId },
        data: { status: "NEGOTIATING" },
      });
      return c;
    });
  }
  @Patch("contracts/:id") async updateContractDetails(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const row = await contract(req, id);
    const d = D.parse(D.ContractDetailsDto, raw);
    if (d.insuranceLimit !== undefined && row.property.dealType !== "JEONSE")
      throw new BadRequestException(
        "보증보험 한도는 전세 계약에서 입력하세요.",
      );
    return db.contract.update({ where: { id }, data: d });
  }
  @Get("contracts/:id") getContract(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return contract(req, id);
  }
  @Patch("contracts/:id/stage") async stage(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    writeAccess(req);
    const d = D.parse(D.StageDto, raw);
    await contract(req, id);
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Contract" WHERE id = ${id}::uuid FOR UPDATE`;
      const c = await tx.contract.findUniqueOrThrow({ where: { id } });
      const stages: ContractStage[] = [
        "PRELIMINARY",
        "SIGNED",
        "INTERIM",
        "COMPLETED",
      ];
      if (stages.indexOf(d.stage) !== stages.indexOf(c.stage) + 1)
        throw new ConflictException("다음 단계로만 진행할 수 있습니다.");
      const result = await tx.contract.update({
        where: { id },
        data: {
          stage: d.stage,
          histories: {
            create: {
              fromStage: c.stage,
              toStage: d.stage,
              actorName: req.actor.name,
            },
          },
        },
      });
      if (d.stage === "COMPLETED") {
        await tx.property.update({
          where: { id: c.propertyId },
          data: { status: "COMPLETED" },
        });
        await tx.revenue.create({
          data: {
            officeId: req.actor.officeId,
            contractId: id,
            amount: c.commission,
          },
        });
      }
      return result;
    });
  }
  @Post("contracts/:id/documents")
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    }),
  )
  async upload(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    writeAccess(req);
    await contract(req, id);
    if (
      !file ||
      file.mimetype !== "application/pdf" ||
      file.buffer.subarray(0, 5).toString() !== "%PDF-"
    )
      throw new BadRequestException("10MB 이하 PDF 파일만 허용됩니다.");
    const storageKey = randomUUID() + ".pdf",
      dir = resolve(process.env.UPLOAD_DIR || "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, storageKey), file.buffer, { flag: "wx" });
    return db.document.create({
      data: {
        contractId: id,
        storageKey,
        originalName: file.originalname.slice(0, 255),
        size: file.size,
      },
      select: { id: true, originalName: true, size: true },
    });
  }
  @Get("documents/:id") async download(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const doc = await db.document.findFirst({
      where: { id, contract: { officeId: req.actor.officeId } },
    });
    if (!doc) throw new NotFoundException();
    const file = await readFile(
      join(resolve(process.env.UPLOAD_DIR || "uploads"), doc.storageKey),
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
    );
    res.send(file);
  }
  @Get("revenues") async revenues(
    @Req() req: AuthRequest,
    @Query("year") raw?: string,
  ) {
    representative(req);
    const year = Number(raw || new Date().getFullYear());
    if (!Number.isInteger(year) || year < 2000 || year > 2200)
      throw new BadRequestException("잘못된 연도");
    const rows = await db.revenue.findMany({
      where: {
        officeId: req.actor.officeId,
        receivedAt: {
          gte: new Date(`${year}-01-01T00:00:00+09:00`),
          lt: new Date(`${year + 1}-01-01T00:00:00+09:00`),
        },
      },
    });
    let cumulative = 0n;
    return Array.from({ length: 12 }, (_, i) => {
      const amount = rows
        .filter(
          (r) =>
            Number(
              new Intl.DateTimeFormat("en", {
                timeZone: "Asia/Seoul",
                month: "numeric",
              }).format(r.receivedAt),
            ) ===
            i + 1,
        )
        .reduce((s, r) => s + BigInt(r.amount.toFixed(0)), 0n);
      cumulative += amount;
      return {
        month: i + 1,
        amount: amount.toString(),
        cumulative: cumulative.toString(),
      };
    });
  }
  @Get("office") office(@Req() req: AuthRequest) {
    representative(req);
    return db.office.findUnique({
      where: { id: req.actor.officeId },
      include: {
        users: {
          select: {
            ...safeUser,
            _count: { select: { properties: true, customers: true } },
          },
        },
      },
    });
  }
  @Post("office/users") async member(
    @Req() req: AuthRequest,
    @Body() raw: unknown,
  ) {
    representative(req);
    const d = D.parse(D.MemberDto, raw);
    return db.user.create({
      data: {
        name: d.name,
        email: d.email.toLowerCase(),
        role: d.role,
        passwordHash: await hash(d.password, 12),
        officeId: req.actor.officeId,
      },
      select: safeUser,
    });
  }
  @Patch("office/users/:id") async role(
    @Req() req: AuthRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() raw: unknown,
  ) {
    representative(req);
    const d = D.parse(D.RoleDto, raw);
    await assignee(req.actor.officeId, id);
    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Office" WHERE id = ${req.actor.officeId}::uuid FOR UPDATE`;
      const u = await tx.user.findUniqueOrThrow({ where: { id } });
      if (
        u.role === "MASTER" &&
        d.role !== "MASTER" &&
        (await tx.user.count({
          where: { officeId: req.actor.officeId, role: "MASTER" },
        })) <= 1
      )
        throw new ConflictException("최소 한 명의 마스터가 필요합니다.");
      return tx.user.update({ where: { id }, data: d, select: safeUser });
    });
  }
}
@Module({
  controllers: [ApiController],
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
class AppModule {}
async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: true });
  app.use(helmet());
  app.use(cookieParser());
  app.use(
    "/api",
    rateLimit({
      windowMs: 60_000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use(
    "/api/auth",
    rateLimit({
      windowMs: 15 * 60_000,
      limit: 30,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.useGlobalFilters(new Errors());
  app.enableShutdownHooks();
  await db.$connect();
  await app.listen(Number(process.env.PORT || 4000), "0.0.0.0");
  for (const sig of ["SIGTERM", "SIGINT"] as const)
    process.on(sig, () => {
      void db.$disconnect();
    });
}
void bootstrap();
