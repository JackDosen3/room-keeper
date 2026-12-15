import {
  IsString,
  ArrayMaxSize,
  IsEmail,
  MinLength,
  MaxLength,
  IsEnum,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsInt,
  IsUUID,
  IsArray,
  IsISO8601,
  IsBoolean,
  IsIn,
  ValidateIf,
  Matches,
  validateSync,
} from "class-validator";
import { plainToInstance, Type } from "class-transformer";
import { BadRequestException } from "@nestjs/common";
import {
  Category,
  DealType,
  PropertyStatus,
  CustomerType,
  ContractStage,
  ScheduleType,
  Role,
} from "@prisma/client";
export function parse<T extends object>(cls: new () => T, raw: unknown): T {
  const dto = plainToInstance(cls, raw);
  const errors = validateSync(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length)
    throw new BadRequestException(
      errors.map((e) => ({ field: e.property, errors: e.constraints })),
    );
  return dto;
}
export class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(100) officeName!: string;
  @IsString() @MinLength(1) @MaxLength(80) name!: string;
  @IsEmail() email!: string;
  @IsString() @MinLength(12) @MaxLength(100) password!: string;
}
export class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MaxLength(100) password!: string;
}
export class RepresentativeDto {
  @IsString() @MinLength(1) @MaxLength(100) password!: string;
}
export class PropertyDto {
  @IsString() @MinLength(2) @MaxLength(160) title!: string;
  @IsEnum(Category) category!: Category;
  @IsEnum(DealType) dealType!: DealType;
  @IsString() @MinLength(2) @MaxLength(300) address!: string;
  @IsString() @MinLength(1) @MaxLength(100) region!: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) latitude?: number;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) longitude?: number;
  @IsNumber() @Min(0.01) @Max(9999999999) area!: number;
  @IsOptional() @IsInt() @Min(-20) @Max(200) floor?: number | null;
  @IsOptional() @IsInt() @Min(1) @Max(200) totalFloors?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) price?: number;
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) deposit?: number;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  monthlyRent?: number;
  @IsOptional() @IsIn(["INCLUDED", "SEPARATE", "NONE"])
  vatType?: "INCLUDED" | "SEPARATE" | "NONE" | null;
  @IsOptional() @IsNumber() @Min(0.01) @Max(9999999999) contractArea?: number | null;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  managementFee?: number;
  @IsOptional()
  @IsIn([
    "",
    "SOUTH",
    "NORTH",
    "EAST",
    "WEST",
    "SOUTHEAST",
    "SOUTHWEST",
    "NORTHEAST",
    "NORTHWEST",
  ])
  direction?: string;
  @IsOptional() @IsString() @MaxLength(100) landlordName?: string;
  @IsOptional() @IsString() @MaxLength(30) landlordPhone?: string;
  @ValidateIf((_, value) => value !== undefined) @IsString() @MaxLength(50)
  landlordCarrier?: string;
  @IsOptional() @IsString() @MaxLength(100) tenantName?: string;
  @IsOptional() @IsString() @MaxLength(30) tenantPhone?: string;
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  expiryDate?: string;
  @IsOptional() @IsBoolean() listedByTenant?: boolean;
  @IsOptional() @IsString() @MaxLength(100) buildingKey?: string;
  @IsOptional() @IsString() @MaxLength(200) detailAddress?: string;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  insuranceLimit?: number;
  @IsOptional()
  @IsArray()
  @IsIn(["NAVER", "ZIGBANG", "DABANG", "OTHER"], { each: true })
  advertisingChannels?: string[];
  @IsOptional() @IsString() @MaxLength(100) commonPassword?: string;
  @IsOptional() @IsString() @MaxLength(100) unitPassword?: string;
  @ValidateIf((_, value) => value !== undefined) @IsString() @MaxLength(2000)
  specialNotes?: string;
  @IsOptional() @IsString() @MaxLength(10000) description?: string;
  @IsOptional() @IsISO8601({ strict: true }) @Matches(/^\d{4}-\d{2}-\d{2}$/) approvalDate?: string | null;
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) premium?: number;
  @IsOptional() @IsBoolean() parkingAvailable?: boolean | null;
  @IsOptional() @IsInt() @Min(0) @Max(100000) parkingSpaces?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(100000) roomCount?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(100000) bathroomCount?: number | null;
  @IsOptional() @IsIn(["SHARED", "SEPARATE"]) bathroomType?: "SHARED" | "SEPARATE" | null;
  @IsOptional() @IsBoolean() isIllegalBuilding?: boolean | null;
  @IsOptional() @IsString() @MaxLength(100) buildingUse?: string;
  @IsOptional() @IsBoolean() coBrokerage?: boolean;
  @ValidateIf((_, value) => value !== undefined) @IsString() @MaxLength(1000)
  coBrokerageNotes?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(5) @IsString({each:true}) @MaxLength(2800000, {each:true})
  @Matches(/^(https:\/\/[^\s]+|data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*)$/, {each:true}) photos?: string[];
  @IsOptional() @IsUUID() assigneeId?: string;
}
export class FavoriteDto {
  @IsBoolean() favorite!: boolean;
}
export class SettlementDto {
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) baseSalary!: number;
  @IsNumber({maxDecimalPlaces:2}) @Min(0) @Max(100) commissionRate!: number;
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) deductionAmount!: number;
}
export class PropertyStatusDto {
  @IsEnum(PropertyStatus) status!: PropertyStatus;
}
export class CustomerDto {
  @IsString() @MinLength(1) @MaxLength(100) name!: string;
  @IsString() @MinLength(7) @MaxLength(30) phone!: string;
  @IsEnum(CustomerType) type!: CustomerType;
  @IsArray() @IsString({ each: true }) regions!: string[];
  @IsArray() @IsEnum(Category, { each: true }) categories!: Category[];
  @IsOptional() @IsEnum(DealType) dealType?: DealType;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  budgetMin?: number;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  budgetMax?: number;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  depositMax?: number;
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) rentMax?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(9999999999) areaMin?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(9999999999) areaMax?: number;
  @IsOptional() @IsUUID() assigneeId?: string;
}
export class NoteDto {
  @IsString() @MinLength(1) @MaxLength(10000) content!: string;
}
export class ContractDto {
  @IsOptional() @IsUUID() assigneeId?: string;
  @IsUUID() propertyId!: string;
  @IsUUID() customerId!: string;
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) amount!: number;
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER) commission!: number;
  @IsOptional() @IsBoolean() coBrokerage?: boolean;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  insuranceLimit?: number;
  @IsOptional() @IsISO8601() signedAt?: string;
  @IsOptional() @IsISO8601() balanceAt?: string;
}
export class StageDto {
  @IsEnum(ContractStage) stage!: ContractStage;
}
export class ScheduleDto {
  @IsString() @MinLength(1) @MaxLength(200) title!: string;
  @IsIn(["MEETING", "CONTRACT", "BALANCE", "GENERAL", "HOLIDAY"]) type!: ScheduleType;
  @IsISO8601() startsAt!: string;
  @IsISO8601() endsAt!: string;
  @IsOptional() @IsInt() @Min(0) @Max(10080) reminderMinutes?: number;
  @IsOptional() @IsUUID() assigneeId?: string;
}
export class TaskDto {
  @IsString() @MinLength(1) @MaxLength(200) title!: string;
  @IsISO8601() dueAt!: string;
}
export class TaskUpdateDto {
  @IsBoolean() done!: boolean;
}
export class MemberDto {
  @IsString() @MinLength(1) @MaxLength(80) name!: string;
  @IsEmail() email!: string;
  @IsString() @MinLength(12) @MaxLength(100) password!: string;
  @IsEnum(Role) role!: Role;
}
export class RoleDto {
  @IsEnum(Role) role!: Role;
}
export class AssignmentDto {
  @IsUUID() assigneeId!: string;
}
export class MapDto {
  @Type(() => Number) @IsNumber() @Min(-90) @Max(90) sw_lat!: number;
  @Type(() => Number) @IsNumber() @Min(-180) @Max(180) sw_lng!: number;
  @Type(() => Number) @IsNumber() @Min(-90) @Max(90) ne_lat!: number;
  @Type(() => Number) @IsNumber() @Min(-180) @Max(180) ne_lng!: number;
  @IsOptional() @IsEnum(Category) category?: Category;
}
export class ContractDetailsDto {
  @IsOptional() @IsBoolean() coBrokerage?: boolean;
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  insuranceLimit?: number;
}
