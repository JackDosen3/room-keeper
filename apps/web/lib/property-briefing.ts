import {
  bathroomTypes, categories, dealTypes, directions, parkingAvailability, vatTypes,
  type Property,
} from "./types";
import { convertArea } from "./property-area";

type Fact = { label: string; value: string };

// Keep every won when a price cannot be written in whole 억 or 만 units.
function amount(value: number | string) {
  const won = Number(value);
  if (!won || won % 10000) return won.toLocaleString("ko-KR") + "원";
  const eok = Math.floor(won / 100000000);
  const man = (won % 100000000) / 10000;
  return [
    eok && eok.toLocaleString("ko-KR") + "억",
    man && man.toLocaleString("ko-KR") + "만",
    "원",
  ].filter(Boolean).join(" ");
}

function area(value: number | string) {
  const meters = Number(value).toLocaleString("ko-KR", { maximumFractionDigits: 2 });
  const pyeong = Number(convertArea(String(value), "m2")).toLocaleString("ko-KR");
  return { meters: meters + " m²", pyeong: "약 " + pyeong + "평" };
}

function prices(p: Property): Fact[] {
  if (p.dealType === "SALE")
    return [{ label: "매매가", value: amount(p.price) }];
  if (p.dealType === "JEONSE")
    return [{ label: "전세 보증금", value: amount(p.deposit) }];
  const rentLabel = p.dealType === "YEARLY" ? "연간 임대료" : p.dealType === "SHORT_TERM" ? "단기 월세" : "월세";
  return [
    { label: "보증금", value: amount(p.deposit) },
    { label: rentLabel, value: amount(p.monthlyRent) },
  ];
}

// Only pass customer-facing information to the printable window.
export function propertyBriefing(p: Property, officeName?: string) {
  const facts: Fact[] = [];
  function add(label: string, value?: string) {
    if (value) facts.push({ label, value });
  }
  if (p.managementFee != null) add("월 관리비", amount(p.managementFee));
  if (p.vatType) add("부가세", vatTypes[p.vatType]);
  if (p.category === "RETAIL" && p.premium != null) add("권리금", amount(p.premium));
  if (p.contractArea != null) {
    const size = area(p.contractArea);
    add("계약면적", size.meters + " (" + size.pyeong + ")");
  }
  const floor = p.floor == null ? "" : p.floor < 0 ? "지하 " + Math.abs(p.floor) + "층" : p.floor + "층";
  const total = p.totalFloors == null ? "" : "총 " + p.totalFloors + "층";
  add("층수", [floor, total].filter(Boolean).join(" / "));
  add("방향", directions[p.direction || ""]);
  if (p.roomCount != null) add("방 개수", p.roomCount + "개");
  add("화장실", [
    p.bathroomCount == null ? "" : p.bathroomCount + "개",
    bathroomTypes[p.bathroomType || ""],
  ].filter(Boolean).join(" · "));
  const parking = parkingAvailability(p);
  add("주차", [
    parking == null ? "" : parking ? "가능" : "불가",
    p.parkingSpaces == null ? "" : p.parkingSpaces + "대",
  ].filter(Boolean).join(" · "));
  add("건축물 용도", p.buildingUse);
  add("사용승인일", p.approvalDate?.replaceAll("-", ". "));
  add("위반건축물 여부", p.isIllegalBuilding == null ? "미확인" : p.isIllegalBuilding ? "위반건축물" : "해당 없음");

  return {
    officeName,
    title: p.title,
    address: [p.address, p.detailAddress].filter(Boolean).join(" "),
    category: categories[p.category],
    dealType: p.dealType === "YEARLY" ? "연세" : dealTypes[p.dealType],
    prices: prices(p),
    area: area(p.area),
    facts,
    description: p.description?.trim(),
    photos: (p.photos || []).filter((src) => /^(https:\/\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(src)).slice(0, 5),
  };
}
