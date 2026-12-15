export function moneyDigits(value: string) {
  return value.replaceAll(",", "");
}

export function formatMoneyInput(value: string) {
  const digits = moneyDigits(value);
  // Keep invalid input visible so validation can report it without changing its value.
  if (!/^\d*$/.test(digits)) return value;
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function moneyInputError(value: string) {
  const digits = moneyDigits(value);
  if (!digits) return "";
  if (!/^\d+$/.test(digits)) return "금액은 0 이상의 정수로 입력해 주세요.";
  const normalized = digits.replace(/^0+(?=\d)/, "");
  const limit = String(Number.MAX_SAFE_INTEGER);
  if (normalized.length > limit.length || (normalized.length === limit.length && normalized > limit))
    return "입력할 수 있는 금액의 범위를 초과했습니다.";
  return "";
}

export function moneyCaretPosition(formatted: string, digitsBeforeCaret: number) {
  if (digitsBeforeCaret <= 0) return 0;
  let digits = 0;
  for (let index = 0; index < formatted.length; index++) {
    if (/\d/.test(formatted[index])) digits++;
    if (digits === digitsBeforeCaret) return index + 1;
  }
  return formatted.length;
}
