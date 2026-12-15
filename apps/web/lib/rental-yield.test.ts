import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateRentalYield } from "./rental-yield";

const base = { salePrice: 1_500_000_000, deposit: 100_000_000, monthlyRent: 5_000_000 };
const loan = { principal: 500_000_000, annualRate: 4.25 };

test("the original no-loan example still yields 4.29% on the purchase price less the deposit", () => {
  const result = calculateRentalYield(base);
  assert.ok(!result.error);
  assert.equal(result.invested, 1_400_000_000);
  assert.equal(result.annualInterest, 0);
  assert.equal(result.monthlyIncome, base.monthlyRent);
  assert.equal(result.annualIncome, 60_000_000);
  assert.equal(result.annualYield?.toFixed(2), "4.29");
  assert.equal(result.annualYield, result.yieldWithoutLoan);
});

test("a loan reduces the invested capital and deducts annual interest before monthly averaging", () => {
  const result = calculateRentalYield({ ...base, loan });
  assert.ok(!result.error);
  assert.equal(result.invested, 900_000_000);
  assert.equal(result.annualInterest, 21_250_000);
  assert.equal(result.annualIncome, 38_750_000);
  assert.equal(result.monthlyIncome, 38_750_000 / 12);
  assert.equal(result.yieldWithoutLoan?.toFixed(2), "4.29");
  assert.equal(result.annualYield?.toFixed(2), "4.31");
});

test("zero rent, negative yields and zero-interest loans are preserved", () => {
  const loss = calculateRentalYield({ ...base, monthlyRent: 0, loan });
  assert.equal(loss.annualIncome, -21_250_000);
  assert.equal(loss.annualYield?.toFixed(2), "-2.36");
  const freeLoan = calculateRentalYield({ ...base, deposit: 0, loan: { ...loan, annualRate: 0 } });
  assert.equal(freeLoan.annualInterest, 0);
  assert.equal(freeLoan.annualYield, 6);
  assert.equal(freeLoan.yieldWithoutLoan, 4);
});

test("invalid amounts, rates and nonpositive investment cannot produce a yield", () => {
  for (const change of [
    { salePrice: 0 }, { salePrice: NaN }, { salePrice: Number.MAX_SAFE_INTEGER + 1 },
    { deposit: -1 }, { deposit: base.salePrice }, { monthlyRent: 1.5 },
    { monthlyRent: Number.MAX_SAFE_INTEGER }, { monthlyRent: Infinity },
    ...[0, -1, 3.5, 1_400_000_000, 1_500_000_000].map((principal) => ({ loan: { ...loan, principal } })),
    ...[NaN, Infinity, -0.1, 101].map((annualRate) => ({ loan: { ...loan, annualRate } })),
  ]) {
    const result = calculateRentalYield({ ...base, ...change });
    assert.ok(result.error);
    assert.equal(result.annualYield, undefined);
  }
});
