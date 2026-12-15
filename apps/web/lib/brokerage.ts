// 공인중개사법 시행규칙 제20조, 별표 1·2. Rates are in 0.01 percentage points.
export const brokerageRuleUrl = "https://www.law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1013419503";

type Band = { below: number; maxRateBps: number; cap?: number };
const housingRates: Record<"sale" | "lease", Band[]> = {
  sale: [
    { below: 50_000_000, maxRateBps: 60, cap: 250_000 },
    { below: 200_000_000, maxRateBps: 50, cap: 800_000 },
    { below: 900_000_000, maxRateBps: 40 },
    { below: 1_200_000_000, maxRateBps: 50 },
    { below: 1_500_000_000, maxRateBps: 60 },
    { below: Infinity, maxRateBps: 70 },
  ],
  lease: [
    { below: 50_000_000, maxRateBps: 50, cap: 200_000 },
    { below: 100_000_000, maxRateBps: 40, cap: 300_000 },
    { below: 600_000_000, maxRateBps: 30 },
    { below: 1_200_000_000, maxRateBps: 40 },
    { below: 1_500_000_000, maxRateBps: 50 },
    { below: Infinity, maxRateBps: 60 },
  ],
};

// Regions sharing the same statutory ceiling have the same estimate. Keep
// the applicable office ordinance with the schedule for local revisions.
const standard = { rates: housingRates, ordinance: "주택중개보수등에관한조례" };
const possessive = { rates: housingRates, ordinance: "주택의중개보수등에관한조례" };
export const brokerageRegions = {
  서울특별시: standard,
  부산광역시: possessive,
  대구광역시: standard,
  인천광역시: standard,
  전남광주통합특별시: standard,
  대전광역시: possessive,
  울산광역시: possessive,
  세종특별자치시: possessive,
  경기도: standard,
  강원특별자치도: standard,
  충청북도: standard,
  충청남도: possessive,
  전북특별자치도: { rates: housingRates, ordinance: "주택의중개보수조례" },
  경상북도: possessive,
  경상남도: possessive,
  제주특별자치도: possessive,
};
export const brokerageProperties = {
  housing: "주택 · 아파트",
  officetel: "오피스텔 (요건 충족)",
  otherOfficetel: "오피스텔 (그 외)",
  shop: "상가",
  office: "빌딩 · 사무실",
  land: "토지",
  factory: "공장 · 창고",
};
export const brokerageDeals = {
  sale: "매매",
  exchange: "교환",
  jeonse: "전세",
  monthly: "월세",
  yearly: "연세",
  short: "단기 (월세 기준)",
};
export type BrokerageInput = {
  region: keyof typeof brokerageRegions;
  property: keyof typeof brokerageProperties;
  deal: keyof typeof brokerageDeals;
  amount: number;
  rent?: number;
  rateBps?: number;
};

export function calculateBrokerage({ region, property, deal, amount, rent, rateBps }: BrokerageInput) {
  const sale = deal === "sale" || deal === "exchange";
  const hasRent = !sale && deal !== "jeonse";
  if (!Number.isSafeInteger(amount) || amount < 0 || (!hasRent && amount === 0))
    return { error: hasRent ? "보증금을 입력해 주세요. 보증금이 없으면 0을 입력하세요." : "거래 금액을 1원 이상 입력해 주세요." };

  // Keep an annual rent as a fraction until the final fee. Rounding the
  // monthly equivalent first can change both the multiplier and the band.
  const divisor = BigInt(deal === "yearly" ? 12 : 1);
  let total = BigInt(amount) * divisor;
  let multiplier: number | undefined;
  if (hasRent) {
    if (rent === undefined || !Number.isSafeInteger(rent) || rent <= 0)
      return { error: (deal === "yearly" ? "연세" : "월세") + "를 1원 이상 입력해 주세요." };
    multiplier = total + BigInt(rent) * BigInt(100) < BigInt(50_000_000) * divisor ? 70 : 100;
    total += BigInt(rent) * BigInt(multiplier);
  }
  if (total > BigInt(Number.MAX_SAFE_INTEGER) * divisor)
    return { error: "거래금액이 계산 가능한 범위를 초과했습니다." };
  const base = Number(total / divisor);
  const schedule = brokerageRegions[region].rates[sale ? "sale" : "lease"];
  const band = schedule.find((item) => base < item.below)!;
  const maxRateBps = property === "housing" ? band.maxRateBps : property === "officetel" ? (sale ? 50 : 40) : 90;
  const cap = property === "housing" ? band.cap : undefined;
  const applied = rateBps ?? maxRateBps;
  if (!Number.isInteger(applied) || applied < 0 || applied > maxRateBps)
    return { error: `요율은 0~${maxRateBps / 100}% 사이에서 소수 둘째 자리까지 입력해 주세요.` };
  const rawFee = Number((total * BigInt(applied)) / (divisor * BigInt(10_000)));
  return {
    base, multiplier, maxRateBps, rateBps: applied, cap,
    fee: Math.min(rawFee, cap ?? Infinity),
    capped: cap !== undefined && rawFee > cap,
  };
}
