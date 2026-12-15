// Older listings can include floor information or other free text in detailAddress.
// Only strip the unit suffix for identifiers we can safely format again.
const unitIdentifier = /^([A-Za-z0-9가-힣-]*[A-Za-z0-9]|[가-힣])(?:\s*호)?$/;

export function splitDetailAddress(value?: string | null) {
  const detail = value?.trim() ?? "";
  const match = detail.match(/^(.+?)\s*동(?=$|\s|[A-Za-z0-9])\s*(.*)$/);
  const unit = match?.[2] ?? detail;
  return {
    building: match?.[1] ?? "",
    unit: unit.match(unitIdentifier)?.[1] ?? unit,
  };
}

export function formatDetailAddress(building: string, unit: string) {
  const block = building.trim().replace(/\s*동$/, "");
  const room = unit.trim().replace(unitIdentifier, "$1호");
  return [block && `${block}동`, room].filter(Boolean).join(" ");
}
