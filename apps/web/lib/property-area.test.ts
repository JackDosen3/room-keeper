import { test } from "node:test";
import assert from "node:assert/strict";
import { convertArea } from "./property-area";

test("area conversion rounds only the derived unit to two decimal places", () => {
  assert.equal(convertArea("100", "m2"), "30.25");
  assert.equal(convertArea("30.25", "pyeong"), "100");
  assert.equal(convertArea("84.97", "m2"), "25.7");
  assert.equal(convertArea("66", "m2"), "19.97");
  assert.equal(convertArea("20", "pyeong"), "66.12");
});

test("clearing either area input clears its counterpart", () => {
  assert.equal(convertArea("", "m2"), "");
  assert.equal(convertArea("", "pyeong"), "");
  assert.equal(convertArea("0", "m2"), "0");
});
