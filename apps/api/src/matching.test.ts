import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreMatch } from "./matching";
const p = {
  region: "서울 강남구",
  category: "RETAIL",
  dealType: "MONTHLY",
  price: 0,
  deposit: 50000000,
  monthlyRent: 3000000,
  area: 100,
};
test("lease matching measures deposit and rent independently", () => {
  const result = scoreMatch(
    {
      regions: ["강남구"],
      categories: ["RETAIL"],
      dealType: "MONTHLY",
      depositMax: 60000000,
      rentMax: 2000000,
    },
    p,
  );
  assert.equal(result.score, 88);
  assert.equal(result.reasons.find((r) => r.label === "월세")?.pass, false);
});
test("no criteria never claims 100 percent compatibility", () =>
  assert.equal(scoreMatch({ regions: [], categories: [] }, p).score, 0));
test("inclusive area boundaries", () =>
  assert.equal(
    scoreMatch({ regions: [], categories: [], areaMin: 100, areaMax: 100 }, p)
      .score,
    100,
  ));

test("annual rent is compared against annual customer rent limit", () => {
  const result = scoreMatch(
    { regions: [], categories: [], dealType: "YEARLY", rentMax: 12000000 },
    {
      region: "제주시",
      category: "HOUSE",
      dealType: "YEARLY",
      price: 0,
      deposit: 0,
      monthlyRent: 13000000,
      area: 30,
    },
  );
  assert.equal(
    result.reasons.find((r) => r.label === "연 임대료")?.pass,
    false,
  );
});
