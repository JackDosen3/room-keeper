import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDetailAddress, splitDetailAddress } from "./property-address";

test("building and unit numbers accept attached, spaced and omitted suffixes", () => {
  for (const value of ["101동 1203호", "101동1203호", " 101 동  1203 호 ", "101동 1203"]) {
    assert.deepEqual(splitDetailAddress(value), { building: "101", unit: "1203" });
  }
  assert.equal(formatDetailAddress("101", "1203"), "101동 1203호");
  assert.equal(formatDetailAddress(" 101 동 ", " 1203 호 "), "101동 1203호");
  assert.equal(formatDetailAddress("A동", "B01호"), "A동 B01호");
  assert.deepEqual(splitDetailAddress("가동B01호"), { building: "가", unit: "B01" });
  assert.equal(formatDetailAddress("가", "001-1"), "가동 001-1호");
});

test("building or unit can be left blank independently", () => {
  for (const empty of [undefined, null, "  "]) {
    assert.deepEqual(splitDetailAddress(empty), { building: "", unit: "" });
  }
  assert.deepEqual(splitDetailAddress("A동"), { building: "A", unit: "" });
  assert.deepEqual(splitDetailAddress("203호"), { building: "", unit: "203" });
  assert.equal(formatDetailAddress("A", ""), "A동");
  assert.equal(formatDetailAddress("", "203"), "203호");
  assert.equal(formatDetailAddress("", ""), "");
});

test("editing the building preserves legacy floor and free-form details", () => {
  for (const value of ["지하 1층 102호", "3층", "별관 전체", "대동빌라 401호 (복층)"]) {
    assert.deepEqual(splitDetailAddress(value), { building: "", unit: value });
    const { building, unit } = splitDetailAddress(`101동 ${value}`);
    assert.equal(building, "101");
    assert.equal(formatDetailAddress("102", unit), `102동 ${value}`);
  }
});
