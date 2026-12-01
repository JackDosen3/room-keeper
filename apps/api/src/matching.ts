export type Criteria = {
  regions: string[];
  categories: string[];
  dealType?: string | null;
  budgetMin?: unknown;
  budgetMax?: unknown;
  depositMax?: unknown;
  rentMax?: unknown;
  areaMin?: unknown;
  areaMax?: unknown;
};
export type Candidate = {
  region: string;
  category: string;
  dealType: string;
  price: unknown;
  deposit: unknown;
  monthlyRent: unknown;
  area: unknown;
};
export function scoreMatch(c: Criteria, p: Candidate) {
  const rules: { label: string; weight: number; pass: boolean }[] = [];
  const add = (
    label: string,
    weight: number,
    active: boolean,
    pass: boolean,
  ) => {
    if (active) rules.push({ label, weight, pass });
  };
  add("거래 유형", 20, !!c.dealType, c.dealType === p.dealType);
  add(
    "지역",
    25,
    c.regions.length > 0,
    c.regions.some((r) => p.region.includes(r)),
  );
  add(
    "매물 유형",
    15,
    c.categories.length > 0,
    c.categories.includes(p.category),
  );
  add(
    "매매 예산",
    25,
    p.dealType === "SALE" && (c.budgetMin != null || c.budgetMax != null),
    (c.budgetMin == null || Number(p.price) >= Number(c.budgetMin)) &&
      (c.budgetMax == null || Number(p.price) <= Number(c.budgetMax)),
  );
  add(
    "보증금",
    15,
    p.dealType !== "SALE" && c.depositMax != null,
    Number(p.deposit) <= Number(c.depositMax),
  );
  add(
    p.dealType === "YEARLY" ? "연 임대료" : "월세",
    10,
    ["MONTHLY", "SHORT_TERM", "YEARLY"].includes(p.dealType) &&
      c.rentMax != null,
    Number(p.monthlyRent) <= Number(c.rentMax),
  );
  add(
    "면적",
    15,
    c.areaMin != null || c.areaMax != null,
    (c.areaMin == null || Number(p.area) >= Number(c.areaMin)) &&
      (c.areaMax == null || Number(p.area) <= Number(c.areaMax)),
  );
  const total = rules.reduce((n, r) => n + r.weight, 0);
  return {
    score: total
      ? Math.round(
          (rules.filter((r) => r.pass).reduce((n, r) => n + r.weight, 0) /
            total) *
            100,
        )
      : 0,
    reasons: rules,
    hasCriteria: total > 0,
  };
}
