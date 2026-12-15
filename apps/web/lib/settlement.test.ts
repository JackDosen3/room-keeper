import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculateSettlement,
  completionDate,
  koreanMonth,
  readSettlementTerms,
  type SettlementContract,
} from "./settlement";
import { calendarRange } from "./calendar-events";

const terms = { baseSalary: 2_000_000, commissionRate: 50, deductionAmount: 100_000 };
const completed = (commission: number | string, date = "2026-12-15T01:00:00Z"): SettlementContract => ({
  stage: "COMPLETED", commission,
  histories: [{ toStage: "COMPLETED", createdAt: date }],
});

test("settlement month follows Korea's month and year boundary", () => {
  assert.equal(koreanMonth("2026-12-31T14:59:59Z"), "2026-12");
  assert.equal(koreanMonth("2026-12-31T15:00:00Z"), "2027-01");
  assert.equal(koreanMonth("invalid"), "");
  const results = calculateSettlement([
    completed(100, "2026-12-31T14:59:59Z"),
    completed(200, "2026-12-31T15:00:00Z"),
  ], "2027-01", terms);
  assert.equal(results.commissionTotal, 200);
});

test("only completed contracts in the selected month contribute to salary", () => {
  const result = calculateSettlement([
    completed("3000000"),
    completed(500_000, "2026-11-30T01:00:00Z"),
    { ...completed(800_000), stage: "SIGNED" },
  ], "2026-12", terms);
  assert.equal(result.completed.length, 1);
  assert.equal(result.commissionTotal, 3_000_000);
  assert.equal(result.incentive, 1_500_000);
  assert.equal(result.payable, 3_400_000);
});

test("round the monthly aggregate once rather than rounding each contract", () => {
  const result = calculateSettlement([completed(1), completed(1)], "2026-12", terms);
  assert.equal(result.incentive, 1);
  assert.equal(calculateSettlement([completed(1)], "2026-12", terms).incentive, 1);
  assert.equal(calculateSettlement([completed(10_001)], "2026-12", { ...terms, commissionRate: 12.34 }).incentive, 1234);
});

test("actual completion overrides planned balance date, using latest history regardless of order", () => {
  const contract = {
    ...completed(100),
    balanceAt: "2026-11-01T00:00:00Z",
    histories: [
      { toStage: "COMPLETED", createdAt: "2026-12-01T00:00:00Z" },
      { toStage: "SIGNED", createdAt: "2027-02-01T00:00:00Z" },
      { toStage: "COMPLETED", createdAt: "2027-01-01T00:00:00Z" },
    ],
  };
  assert.equal(completionDate(contract), "2027-01-01T00:00:00Z");
  assert.equal(calculateSettlement([contract], "2026-11", terms).completed.length, 0);
  assert.equal(calculateSettlement([contract], "2027-01", terms).completed.length, 1);
});

test("legacy contracts require balance date; unrelated updatedAt cannot assign a settlement month", () => {
  const contract = { ...completed(100), histories: [], updatedAt: "2026-12-15T00:00:00Z" };
  assert.equal(completionDate(contract), undefined);
  assert.equal(calculateSettlement([contract], "2026-12", terms).completed.length, 0);
  assert.equal(completionDate({ ...contract, balanceAt: "invalid" }), undefined);
  assert.equal(calculateSettlement([{ ...contract, balanceAt: "2026-12-15T00:00:00Z" }], "2026-12", terms).completed.length, 1);
});

test("current saved conditions parse database decimals and allow zero rate or a negative net settlement", () => {
  const stored = readSettlementTerms({ baseSalary: "2000000", commissionRate: "25.50", deductionAmount: "100000" });
  assert.deepEqual(stored, { baseSalary: 2_000_000, commissionRate: 25.5, deductionAmount: 100_000 });
  assert.equal(calculateSettlement([completed(400_000)], "2026-12", stored).payable, 2_002_000);
  assert.equal(calculateSettlement([completed(400_000)], "2026-12", { baseSalary: 0, commissionRate: 0, deductionAmount: 100 }).payable, -100);
});

test("invalid conditions and unsafe monetary totals are rejected instead of producing an inaccurate export", () => {
  for (const change of [{ commissionRate: 100.01 }, { commissionRate: 1.001 }, { baseSalary: -1 }, { deductionAmount: 0.1 }, { baseSalary: Infinity }]) {
    assert.throws(() => readSettlementTerms({ ...terms, ...change }));
  }
  assert.throws(() => calculateSettlement([completed(-1)], "2026-12", terms));
  assert.throws(() => calculateSettlement([completed(Number.MAX_SAFE_INTEGER), completed(1)], "2026-12", terms));
  assert.equal(calculateSettlement([completed(100)], "2026-13", terms).completed.length, 0);
});

test("same-day and multi-day holiday ranges include the UI's end day", () => {
  assert.deepEqual(calendarRange("HOLIDAY", "2026-12-15T00:00:00Z", "2026-12-15T01:00:00Z"), {
    start: "2026-12-15", end: "2026-12-16", allDay: true,
  });
  assert.deepEqual(calendarRange("HOLIDAY", "2026-12-30T00:00:00Z", "2027-01-02T01:00:00Z"), {
    start: "2026-12-30", end: "2027-01-03", allDay: true,
  });
});

test("timed calendar events retain Korea's wall-clock time across UTC day boundaries", () => {
  assert.deepEqual(calendarRange("MEETING", "2026-12-15T23:00:00Z", "2026-12-16T00:00:00Z"), {
    start: "2026-12-16T08:00:00", end: "2026-12-16T09:00:00", allDay: false,
  });
});
