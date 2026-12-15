import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, PropertyDto, MapDto, ScheduleDto, SettlementDto } from "./dto";
const property = {
  title: "역삼 오피스",
  category: "BUILDING",
  dealType: "MONTHLY",
  address: "서울 강남구",
  region: "강남구",
  latitude: 37.5,
  longitude: 127,
  area: 80,
};
test("tenant ID cannot be injected through property payload", () =>
  assert.throws(() =>
    parse(PropertyDto, { ...property, officeId: "injected" }),
  ));
test("monetary amounts must be nonnegative safe integers", () => {
  for (const price of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => parse(PropertyDto, { ...property, price }));
});
test("invalid bounds are rejected while numeric query strings are converted", () => {
  assert.throws(() =>
    parse(MapDto, {
      sw_lat: "oops",
      sw_lng: "127",
      ne_lat: "38",
      ne_lng: "128",
    }),
  );
  assert.equal(
    parse(MapDto, {
      sw_lat: "37.5",
      sw_lng: "127",
      ne_lat: "38",
      ne_lng: "128",
    }).sw_lat,
    37.5,
  );
});

test("all five deal types persist while legacy generic rental is rejected", () => {
  for (const dealType of ["SALE", "JEONSE", "MONTHLY", "SHORT_TERM", "YEARLY"])
    assert.equal(
      parse(PropertyDto, { ...property, dealType }).dealType,
      dealType,
    );
  assert.throws(() => parse(PropertyDto, { ...property, dealType: "LEASE" }));
});
test("optional area is not coerced to zero and expiry must be a valid date", () => {
  assert.equal(parse(PropertyDto, property).contractArea, undefined);
  for (const field of ["contractArea", "floor", "totalFloors"] as const)
    assert.equal(parse(PropertyDto, { ...property, [field]: null })[field], null);
  assert.throws(() => parse(PropertyDto, { ...property, contractArea: 0 }));
  assert.throws(() =>
    parse(PropertyDto, { ...property, expiryDate: "2027-02-30" }),
  );
  assert.throws(() =>
    parse(PropertyDto, { ...property, expiryDate: "tomorrow" }),
  );
  assert.throws(() =>
    parse(PropertyDto, { ...property, direction: "invalid" }),
  );
  assert.throws(() =>
    parse(PropertyDto, { ...property, advertisingChannels: ["unknown"] }),
  );
  assert.equal(
    parse(PropertyDto, { ...property, expiryDate: "2027-03-01" }).expiryDate,
    "2027-03-01",
  );
});

test("new property fields validate dates, nonnegative counts, immutable creator and image formats",()=> {
  for(const extra of [{approvalDate:"2026-02-30"},{parkingSpaces:-1},{parkingSpaces:1.5},{premium:-1},{createdByName:"someone"},{photos:["data:image/svg+xml;base64,PHN2Zz4="]},{photos:["http://example.com/photo.jpg"]},{photos:Array(6).fill("https://example.com/photo.jpg")}])
    assert.throws(()=>parse(PropertyDto,{...property,...extra}));
  const result=parse(PropertyDto,{...property,approvalDate:null,parkingSpaces:null,photos:["data:image/png;base64,aGVsbG8="],coBrokerage:true,buildingUse:"업무시설",premium:100});
  assert.equal(result.parkingSpaces,null);
  assert.equal(result.approvalDate,null);
  assert.equal(result.coBrokerage,true);
});

test("calendar accepts exactly requested new types and payroll rejects invalid commission rates",()=> {
  for(const type of ["MEETING","CONTRACT","BALANCE","GENERAL","HOLIDAY"])
    assert.equal(parse(ScheduleDto,{title:"일정",type,startsAt:"2026-12-15T10:00:00+09:00",endsAt:"2026-12-15T11:00:00+09:00"}).type,type);
  assert.throws(()=>parse(ScheduleDto,{title:"일정",type:"EXPIRY",startsAt:"2026-12-15T10:00:00+09:00",endsAt:"2026-12-15T11:00:00+09:00"}));
  for(const commissionRate of [-1,101,33.333]) assert.throws(()=>parse(SettlementDto,{baseSalary:0,commissionRate,deductionAmount:0}));
  assert.equal(parse(SettlementDto,{baseSalary:1000000,commissionRate:33.33,deductionAmount:100}).commissionRate,33.33);
});

test("property facility counts reject invalid inputs while preserving zero and unknown", () => {
  for (const field of ["roomCount", "bathroomCount"] as const) {
    for (const value of [-1, 1.5, 100001, "2", true])
      assert.throws(() => parse(PropertyDto, { ...property, [field]: value }));
    assert.equal(parse(PropertyDto, { ...property, [field]: 0 })[field], 0);
    assert.equal(parse(PropertyDto, { ...property, [field]: null })[field], null);
    assert.equal(parse(PropertyDto, property)[field], undefined);
  }
});

test("bathroom classification and building violation remain explicitly selected nullable values", () => {
  for (const bathroomType of ["SHARED", "SEPARATE", null] as const)
    assert.equal(parse(PropertyDto, { ...property, bathroomType }).bathroomType, bathroomType);
  for (const bathroomType of ["", "UNKNOWN", false, 1])
    assert.throws(() => parse(PropertyDto, { ...property, bathroomType }));
  for (const isIllegalBuilding of [true, false, null])
    assert.equal(parse(PropertyDto, { ...property, isIllegalBuilding }).isIllegalBuilding, isIllegalBuilding);
  for (const isIllegalBuilding of ["true", "false", 0, 1])
    assert.throws(() => parse(PropertyDto, { ...property, isIllegalBuilding }));
  // Retail properties can have rooms and bathrooms as well as houses.
  assert.equal(parse(PropertyDto, { ...property, category: "RETAIL", roomCount: 1 }).roomCount, 1);
});

test("property VAT and parking preserve explicit, unknown and omitted values", () => {
  const original = parse(PropertyDto, property);
  assert.equal(original.vatType, undefined);
  assert.equal(original.parkingAvailable, undefined);
  for (const vatType of ["INCLUDED", "SEPARATE", "NONE", null])
    assert.equal(parse(PropertyDto, { ...property, vatType }).vatType, vatType);
  for (const parkingAvailable of [true, false, null])
    assert.equal(parse(PropertyDto, { ...property, parkingAvailable }).parkingAvailable, parkingAvailable);
  for (const vatType of ["", "UNKNOWN", true, 0])
    assert.throws(() => parse(PropertyDto, { ...property, vatType }));
  for (const parkingAvailable of [1, 0, "true", "false"])
    assert.throws(() => parse(PropertyDto, { ...property, parkingAvailable }));
});

test("carrier and private property notes are bounded strings that can be cleared", () => {
  for (const [field, limit] of [
    ["landlordCarrier", 50],
    ["specialNotes", 2000],
    ["coBrokerageNotes", 1000],
  ] as const) {
    assert.equal(parse(PropertyDto, property)[field], undefined);
    for (const value of ["", "가".repeat(limit)])
      assert.equal(parse(PropertyDto, { ...property, [field]: value })[field], value);
    for (const value of [null, 123, ["내용"], "가".repeat(limit + 1)])
      assert.throws(() => parse(PropertyDto, { ...property, [field]: value }));
  }
});
