import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMoneyInput, moneyCaretPosition, moneyDigits, moneyInputError } from "./money-input";

test("money input formats displayed digits and submits the exact unformatted amount", () => {
  for (const [raw, displayed] of [["10000", "10,000"], ["150000000", "150,000,000"], ["1200000", "1,200,000"]]) {
    assert.equal(formatMoneyInput(raw), displayed);
    assert.equal(formatMoneyInput(displayed), displayed);
    assert.equal(moneyDigits(displayed), raw);
    assert.equal(moneyInputError(displayed), "");
  }
  assert.equal(formatMoneyInput(""), "");
  assert.equal(formatMoneyInput("0"), "0");
  assert.equal(moneyDigits(""), "");
});

test("money input rejects invalid or unsafe values without silently changing the amount", () => {
  for (const value of ["-10,000", "1.5", "1e3", "abc"]) {
    assert.equal(formatMoneyInput(value), value);
    assert.notEqual(moneyInputError(value), "");
  }
  assert.equal(moneyInputError("9,007,199,254,740,991"), "");
  assert.notEqual(moneyInputError("9,007,199,254,740,992"), "");
  assert.equal(formatMoneyInput("9007199254740993"), "9,007,199,254,740,993");
});

test("money input preserves the digit-relative cursor when commas are added or removed", () => {
  assert.equal(moneyCaretPosition("10,000", 2), 2);
  assert.equal(moneyCaretPosition("100,000", 4), 5);
  assert.equal(moneyCaretPosition("100", 3), 3);
  assert.equal(moneyCaretPosition("", 0), 0);
});
