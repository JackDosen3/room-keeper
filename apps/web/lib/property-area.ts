// 400 m² = 121평. Convert hundredths as integers to avoid rounding
// a midpoint such as 66 m² (19.965평) down to 19.96.
export function convertArea(value: string, from: "m2" | "pyeong") {
  const amount = Number(value);
  if (!value.trim() || !Number.isFinite(amount)) return "";
  const hundredths = Math.round(amount * 100);
  const converted = from === "m2"
    ? (hundredths * 121) / 400
    : (hundredths * 400) / 121;
  return String(Math.round(converted) / 100);
}
