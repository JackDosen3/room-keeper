import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, PropertyDto, MapDto } from "./dto";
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
