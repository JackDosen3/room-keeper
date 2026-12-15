import {
  PrismaClient,
  Category,
  DealType,
  PropertyStatus,
  CustomerType,
  ContractStage,
  ScheduleType,
} from "@prisma/client";
import { hash } from "bcryptjs";
import { initialDemo } from "../../web/lib/demo";
const db = new PrismaClient();
async function main() {
  if (process.env.NODE_ENV === "production")
    throw new Error("데모 seed는 개발 환경에서만 실행하세요.");
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 12)
    throw new Error("SEED_PASSWORD must contain at least 12 characters");
  const email = "demo@roomkeeper.local";
  if (await db.user.findUnique({ where: { email } }))
    throw new Error(
      "이미 seed 계정이 있습니다. 기존 데이터는 변경하지 않았습니다.",
    );
  const demo = initialDemo();
  await db.$transaction(async (tx) => {
    const office = await tx.office.create({
      data: { name: demo.user.office!.name },
    });
    const user = await tx.user.create({
      data: {
        officeId: office.id,
        name: demo.user.name,
        email,
        passwordHash: await hash(password, 12),
        role: "MASTER",
      },
    });
    const propertyIds = new Map<string, string>(),
      customerIds = new Map<string, string>();
    for (const p of demo.properties) {
      const { id, assignee, assigneeId, isFavorite, ...rest } = p;
      const row = await tx.property.create({
        data: {
          ...rest,
          category: p.category as Category,
          dealType: p.dealType as DealType,
          status: p.status as PropertyStatus,
          officeId: office.id,
          assigneeId: user.id,
          createdByName:user.name,
        },
      });
      propertyIds.set(id, row.id);
    }
    for (const c of demo.customers) {
      const { id, assignee, assigneeId, notes, ...rest } = c;
      const row = await tx.customer.create({
        data: {
          ...rest,
          type: c.type as CustomerType,
          categories: c.categories as Category[],
          dealType: c.dealType as DealType,
          officeId: office.id,
          assigneeId: user.id,
        },
      });
      customerIds.set(id, row.id);
    }
    for (const c of demo.contracts) {
      const row = await tx.contract.create({
        data: {
          officeId: office.id,
          propertyId: propertyIds.get(c.propertyId)!,
          assigneeId: user.id,
          customerId: customerIds.get(c.customerId)!,
          amount: c.amount,
          commission: c.commission,
          stage: c.stage as ContractStage,
          balanceAt: c.balanceAt,
          histories: {
            create: { toStage: c.stage as ContractStage, actorName: user.name },
          },
        },
      });
      if (c.stage === "COMPLETED")
        await tx.revenue.create({
          data: {
            officeId: office.id,
            contractId: row.id,
            amount: row.commission,
          },
        });
    }
    for (const s of demo.schedules) {
      const { id, assignee, assigneeId, ...rest } = s;
      await tx.schedule.create({
        data: {
          ...rest,
          type: s.type as ScheduleType,
          officeId: office.id,
          assigneeId: user.id,
        },
      });
    }
    for (const t of demo.tasks) {
      const { id, ...rest } = t;
      await tx.task.create({
        data: { ...rest, officeId: office.id, assigneeId: user.id },
      });
    }
  });
  console.log(
    "Seed complete. Login: demo@roomkeeper.local (password: SEED_PASSWORD)",
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
