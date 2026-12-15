export type SettlementTerms = {
  baseSalary: number;
  commissionRate: number;
  deductionAmount: number;
};
export type SettlementContract = {
  stage: string;
  commission: string | number;
  balanceAt?: string | null;
  histories: { toStage: string; createdAt: string }[];
};
export const defaultSettlementTerms: SettlementTerms = {
  baseSalary: 0,
  commissionRate: 0,
  deductionAmount: 0,
};

export function koreanMonth(value: string | Date) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit",
  }).formatToParts(date);
  return `${parts.find((p) => p.type === "year")?.value}-${parts.find((p) => p.type === "month")?.value}`;
}

/** Ignore unrelated edits: updatedAt is never evidence of a completion date. */
export function completionDate(contract: SettlementContract): string | undefined {
  const completed = contract.histories
    .filter((h) => h.toStage === "COMPLETED" && Number.isFinite(Date.parse(h.createdAt)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  if (completed) return completed.createdAt;
  if (contract.balanceAt && Number.isFinite(Date.parse(contract.balanceAt)))
    return contract.balanceAt;
  return undefined;
}

export function validSettlementTerms(terms: SettlementTerms) {
  return Number.isSafeInteger(terms.baseSalary) && terms.baseSalary >= 0 &&
    Number.isSafeInteger(terms.deductionAmount) && terms.deductionAmount >= 0 &&
    Number.isFinite(terms.commissionRate) && terms.commissionRate >= 0 && terms.commissionRate <= 100 &&
    Math.abs(terms.commissionRate * 100 - Math.round(terms.commissionRate * 100)) < 1e-7;
}

export function readSettlementTerms(raw: unknown): SettlementTerms {
  const data = raw as Record<string, unknown>;
  const terms = {
    baseSalary: Number(data?.baseSalary),
    commissionRate: Number(data?.commissionRate),
    deductionAmount: Number(data?.deductionAmount),
  };
  if (!validSettlementTerms(terms)) throw new Error("정산 조건은 기본급·공제액은 0 이상의 정수, 비율은 0~100%의 소수 둘째 자리까지 입력해 주세요.");
  return terms;
}

function safeNumber(value: bigint) {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new Error("정산 금액이 계산 가능한 범위를 초과했습니다.");
  return number;
}

/** Round the aggregate commission share once, to the nearest whole won. */
export function calculateSettlement<T extends SettlementContract>(
  contracts: T[], month: string, terms: SettlementTerms,
) {
  if (!validSettlementTerms(terms)) throw new Error("정산 조건을 확인해 주세요. 비율은 소수 둘째 자리까지 입력할 수 있습니다.");
  const completed = /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ? contracts.filter((c) => {
        const date = completionDate(c);
        return c.stage === "COMPLETED" && date && koreanMonth(date) === month;
      })
    : [];
  let total = BigInt(0);
  for (const contract of completed) {
    const commission = Number(contract.commission);
    if (!Number.isSafeInteger(commission) || commission < 0)
      throw new Error("계약의 중개보수 금액을 확인해 주세요.");
    total += BigInt(commission);
  }
  const commissionTotal = safeNumber(total);
  const basisPoints = BigInt(Math.round(terms.commissionRate * 100));
  const incentive = safeNumber((total * basisPoints + BigInt(5000)) / BigInt(10000));
  const payable = safeNumber(BigInt(terms.baseSalary) + BigInt(incentive) - BigInt(terms.deductionAmount));
  return { completed, commissionTotal, incentive, payable };
}
