import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateBrokerage, type BrokerageInput } from "./brokerage";

const sale = { region: "서울특별시", property: "housing", deal: "sale", amount: 800_000_000 } as const;

function quote(input: BrokerageInput) {
  const result = calculateBrokerage(input);
  if (result.error !== undefined) assert.fail(result.error);
  return result;
}

// 서울특별시 부동산 중개보수 요율표
// https://land.seoul.go.kr/land/broker/brokerageCommission.do
test("housing sales and exchanges switch rates at the exact lower bound of each band", () => {
  for (const deal of ["sale", "exchange"] as const) {
    for (const [amount, below, at] of [
      [50_000_000, 60, 50],
      [200_000_000, 50, 40],
      [900_000_000, 40, 50],
      [1_200_000_000, 50, 60],
      [1_500_000_000, 60, 70],
    ]) {
      assert.equal(quote({ ...sale, deal, amount: amount - 1 }).maxRateBps, below);
      assert.equal(quote({ ...sale, deal, amount }).maxRateBps, at);
    }
  }
  assert.equal(quote({ ...sale, deal: "exchange", amount: 1_500_000_000 }).fee, 10_500_000);
});

test("housing leases use their own thresholds, including the 600 million won band", () => {
  for (const [amount, below, at] of [
    [50_000_000, 50, 40],
    [100_000_000, 40, 30],
    [600_000_000, 30, 40],
    [1_200_000_000, 40, 50],
    [1_500_000_000, 50, 60],
  ]) {
    assert.equal(quote({ ...sale, deal: "jeonse", amount: amount - 1 }).maxRateBps, below);
    assert.equal(quote({ ...sale, deal: "jeonse", amount }).maxRateBps, at);
  }
  assert.equal(quote({ ...sale, deal: "jeonse", amount: 1_500_000_000 }).fee, 9_000_000);
});

test("each housing fee ceiling limits the calculated fee without inflating lower fees", () => {
  for (const [deal, amount, cap, fee, capped] of [
    ["sale", 20_000_000, 250_000, 120_000, false],
    ["sale", 49_000_000, 250_000, 250_000, true],
    ["sale", 100_000_000, 800_000, 500_000, false],
    ["sale", 190_000_000, 800_000, 800_000, true],
    ["jeonse", 20_000_000, 200_000, 100_000, false],
    ["jeonse", 49_000_000, 200_000, 200_000, true],
    ["jeonse", 60_000_000, 300_000, 240_000, false],
    ["jeonse", 90_000_000, 300_000, 300_000, true],
  ] as const) {
    const result = quote({ ...sale, deal, amount });
    assert.deepEqual([result.cap, result.fee, result.capped], [cap, fee, capped]);
  }
});

test("the 70 multiplier applies only when deposit plus 100 months of rent is below 50 million", () => {
  for (const deal of ["monthly", "short"] as const) {
    const below = quote({ ...sale, deal, amount: 9_999_999, rent: 400_000 });
    assert.deepEqual([below.multiplier, below.base, below.maxRateBps, below.fee], [70, 37_999_999, 50, 189_999]);
    const exact = quote({ ...sale, deal, amount: 10_000_000, rent: 400_000 });
    assert.deepEqual([exact.multiplier, exact.base, exact.maxRateBps, exact.fee], [100, 50_000_000, 40, 200_000]);
  }
  assert.equal(quote({ ...sale, deal: "monthly", amount: 0, rent: 1_000_000 }).fee, 300_000);
});

test("annual rent is divided by 12 without truncating the monthly estimate or intermediate base", () => {
  const exact = quote({ ...sale, deal: "yearly", amount: 9_999_950, rent: 4_800_006 });
  assert.deepEqual([exact.multiplier, exact.base, exact.maxRateBps], [100, 50_000_000, 40]);
  const fractional = quote({ ...sale, deal: "yearly", amount: 66_666_650, rent: 12_000_002 });
  assert.equal(fractional.base, 166_666_666);
  assert.equal(fractional.fee, 500_000);
});

test("only qualifying officetels get the lower rates for sales, exchanges and leases", () => {
  for (const deal of ["sale", "exchange", "jeonse"] as const) {
    const result = quote({ ...sale, region: "경기도", property: "officetel", deal });
    assert.equal(result.maxRateBps, deal === "jeonse" ? 40 : 50);
    assert.equal(result.fee, deal === "jeonse" ? 3_200_000 : 4_000_000);
  }
  for (const property of ["otherOfficetel", "shop", "office", "land", "factory"] as const) {
    const purchase = quote({ ...sale, property });
    assert.deepEqual([purchase.maxRateBps, purchase.fee], [90, 7_200_000]);
    const lease = quote({ ...sale, property, deal: "monthly", amount: 10_000_000, rent: 300_000 });
    assert.deepEqual([lease.base, lease.maxRateBps, lease.fee], [31_000_000, 90, 279_000]);
  }
});

test("a negotiated rate can reduce the charge below the housing fee ceiling", () => {
  const result = quote({ ...sale, amount: 180_000_000, rateBps: 35 });
  assert.deepEqual([result.maxRateBps, result.rateBps, result.fee, result.capped], [50, 35, 630_000, false]);
  assert.equal(quote({ ...sale, rateBps: 40 }).fee, 3_200_000);
  assert.equal(quote({ ...sale, rateBps: 0 }).fee, 0);
  assert.ok(calculateBrokerage({ ...sale, rateBps: 41 }).error);
  assert.ok(calculateBrokerage({ ...sale, deal: "jeonse", amount: 100_000_000, rateBps: 31 }).error);
});

test("invalid amounts, missing rent, unsafe conversion and invalid negotiated rates are rejected", () => {
  for (const changes of [
    { amount: 0 }, { amount: -1 }, { amount: NaN }, { amount: 1.5 },
    { amount: Number.MAX_SAFE_INTEGER + 1 },
    { deal: "monthly" }, { deal: "monthly", rent: 0 }, { deal: "yearly", rent: -1 }, { deal: "short", rent: Infinity },
    { deal: "monthly", rent: Number.MAX_SAFE_INTEGER },
    { rateBps: -1 }, { rateBps: NaN }, { rateBps: 39.5 },
  ] as const) {
    assert.ok(calculateBrokerage({ ...sale, ...changes }).error, JSON.stringify(changes));
  }
});
