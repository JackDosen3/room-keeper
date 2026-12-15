type RentalYieldInput = {
  salePrice: number;
  deposit: number;
  monthlyRent: number;
  loan?: { principal: number; annualRate: number };
};

export function calculateRentalYield({
  salePrice,
  deposit,
  monthlyRent,
  loan,
}: RentalYieldInput) {
  if (!Number.isSafeInteger(salePrice) || salePrice <= 0)
    return { error: "매매가는 1원 이상의 정수로 입력해 주세요." };
  if (!Number.isSafeInteger(deposit) || deposit < 0)
    return { error: "보증금은 0원 이상의 정수로 입력해 주세요." };
  if (!Number.isSafeInteger(monthlyRent) || monthlyRent < 0)
    return { error: "월 임대료는 0원 이상의 정수로 입력해 주세요." };

  const purchaseCapital = salePrice - deposit;
  if (purchaseCapital <= 0)
    return { error: "보증금은 매매가보다 작아야 합니다." };
  if (loan) {
    if (!Number.isSafeInteger(loan.principal) || loan.principal <= 0)
      return { error: "대출 금액은 1원 이상의 정수로 입력해 주세요." };
    if (loan.principal >= purchaseCapital)
      return { error: "보증금과 대출 금액의 합은 매매가보다 작아야 합니다." };
    if (!Number.isFinite(loan.annualRate) || loan.annualRate < 0 || loan.annualRate > 100)
      return { error: "대출 연이율은 0~100%로 입력해 주세요." };
  }

  const invested = purchaseCapital - (loan?.principal ?? 0);
  const annualRent = monthlyRent * 12;
  if (!Number.isSafeInteger(annualRent))
    return { error: "연간 임대료가 계산 가능한 범위를 초과했습니다." };
  // Keep the full year's interest intact until display, including fractional won.
  const annualInterest = loan ? (loan.principal * loan.annualRate) / 100 : 0;
  const annualIncome = annualRent - annualInterest;
  return {
    invested,
    annualInterest,
    monthlyIncome: annualIncome / 12,
    annualIncome,
    yieldWithoutLoan: (annualRent / purchaseCapital) * 100,
    annualYield: (annualIncome / invested) * 100,
  };
}
