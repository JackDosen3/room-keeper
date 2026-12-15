export type Property = {
  id: string;
  title: string;
  category: string;
  dealType: string;
  status: string;
  address: string;
  region: string;
  latitude: number | string | null;
  longitude: number | string | null;
  area: number | string;
  buildingKey?: string;
  detailAddress?: string;
  listedByTenant?: boolean;
  insuranceLimit?: number | string;
  advertisingChannels?: string[];
  contractArea?: number | string | null;
  floor?: number | null;
  totalFloors?: number | null;
  price: number | string;
  deposit: number | string;
  monthlyRent: number | string;
  vatType?: keyof typeof vatTypes | null;
  managementFee?: number | string;
  direction?: string;
  landlordName?: string;
  landlordPhone?: string;
  landlordCarrier?: string;
  tenantName?: string;
  tenantPhone?: string;
  expiryDate?: string;
  commonPassword?: string;
  unitPassword?: string;
  specialNotes?: string;
  description?: string;
  approvalDate?: string | null;
  premium?: number | string;
  parkingSpaces?: number | null;
  parkingAvailable?: boolean | null;
  roomCount?: number | null;
  bathroomCount?: number | null;
  bathroomType?: "SHARED" | "SEPARATE" | null;
  isIllegalBuilding?: boolean | null;
  buildingUse?: string;
  coBrokerage?: boolean;
  coBrokerageNotes?: string;
  photos?: string[];
  createdByName?: string;
  isFavorite?: boolean;
  createdAt: string;
  assigneeId: string;
  assignee?: { name: string };
};
export type Customer = {
  id: string;
  name: string;
  phone: string;
  type: string;
  regions: string[];
  categories: string[];
  dealType?: string;
  budgetMax?: number | string;
  depositMax?: number | string;
  rentMax?: number | string;
  areaMin?: number | string;
  areaMax?: number | string;
  notes: {
    id: string;
    content: string;
    authorName: string;
    createdAt: string;
  }[];
  assigneeId: string;
  assignee?: { name: string };
};
export type Schedule = {
  id: string;
  title: string;
  type: string;
  startsAt: string;
  endsAt: string;
  reminderMinutes: number;
  assigneeId?: string;
  assignee?: { name: string };
};
export type Task = { id: string; title: string; done: boolean; dueAt: string };
export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  officeId: string;
  office?: { name: string };
  _count?: { properties: number; customers: number };
};
export type Contract = {
  id: string;
  propertyId: string;
  customerId: string;
  property: Property;
  customer: Customer;
  stage: string;
  amount: string | number;
  commission: string | number;
  balanceAt?: string;
  signedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  assigneeId?: string;
  assignee?: { name: string };
  coBrokerage?: boolean;
  insuranceLimit?: number | string;
  documents: { id: string; originalName: string; size: number }[];
  histories: {
    id: string;
    fromStage?: string;
    toStage: string;
    actorName: string;
    createdAt: string;
  }[];
};
export const categories: Record<string, string> = {
  BUILDING: "빌딩",
  RETAIL: "상가",
  LAND: "토지",
  HOUSE: "주택",
  FACTORY: "공장",
  WAREHOUSE: "창고",
};
export const statuses: Record<string, string> = {
  VACANT: "계약 전",
  NEGOTIATING: "계약 중",
  COMPLETED: "완료",
};
export const stages: Record<string, string> = {
  PRELIMINARY: "가계약",
  SIGNED: "본계약",
  INTERIM: "중도금",
  COMPLETED: "잔금 완료",
};
export const customerTypes: Record<string, string> = {
  LANDLORD: "임대인",
  TENANT: "임차인",
  SELLER: "매도인",
  BUYER: "매수인",
};
export const scheduleTypes: Record<string, string> = {
  CONTRACT: "계약",
  MEETING: "미팅",
  GENERAL: "일반 일정",
  BALANCE: "잔금",
  HOLIDAY: "휴무",
};
export const roles: Record<string, string> = {
  MASTER: "마스터",
  AGENT: "일반 중개사",
  INTERN: "인턴",
};
export function money(value: unknown) {
  const n = Number(value || 0);
  if (n === 0) return "0원";
  if (n >= 1e8)
    return `${(n / 1e8).toLocaleString("ko-KR", { maximumFractionDigits: 2 })}억`;
  return `${(n / 1e4).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만`;
}
export function price(p: Property) {
  if (p.dealType === "SALE") return money(p.price);
  if (p.dealType === "JEONSE") return money(p.deposit);
  if (p.dealType === "YEARLY")
    return `${money(p.deposit)} / 연 ${money(p.monthlyRent)}`;
  return `${money(p.deposit)} / ${money(p.monthlyRent)}`;
}

export const dealTypes: Record<string, string> = {
  SALE: "매매",
  JEONSE: "전세",
  MONTHLY: "월세",
  SHORT_TERM: "단기",
  YEARLY: "연(년)세",
};
export const directions: Record<string, string> = {
  SOUTH: "남향",
  NORTH: "북향",
  EAST: "동향",
  WEST: "서향",
  SOUTHEAST: "남동향",
  SOUTHWEST: "남서향",
  NORTHEAST: "북동향",
  NORTHWEST: "북서향",
};
export const advertisingChannels: Record<string, string> = {
  NAVER: "네이버 부동산",
  ZIGBANG: "직방",
  DABANG: "다방",
  OTHER: "기타",
};
export const bathroomTypes: Record<string, string> = {
  SHARED: "남녀공용",
  SEPARATE: "남녀구분",
};
export const vatTypes = {
  INCLUDED: "포함",
  SEPARATE: "별도",
  NONE: "해당 없음",
};
export function parkingAvailability(p?: Property | null) {
  if (p?.parkingAvailable !== undefined) return p.parkingAvailable;
  // Older demo listings only recorded a count.
  return p?.parkingSpaces == null ? null : p.parkingSpaces > 0;
}
export const buildingUses = [
  "단독주택",
  "공동주택",
  "제1종 근린생활시설",
  "제2종 근린생활시설",
  "문화 및 집회시설",
  "종교시설",
  "판매시설",
  "운수시설",
  "의료시설",
  "교육연구시설",
  "노유자시설",
  "수련시설",
  "운동시설",
  "업무시설",
  "숙박시설",
  "위락시설",
  "공장",
  "창고시설",
  "위험물 저장 및 처리시설",
  "자동차 관련 시설",
  "동물 및 식물 관련 시설",
  "자원순환 관련 시설",
  "교정시설",
  "국방·군사시설",
  "방송통신시설",
  "발전시설",
  "묘지 관련 시설",
  "관광 휴게시설",
  "장례시설",
  "야영장 시설",
  "기타",
];
export function parentRegion(region: string) {
  const parts = region.trim().split(/\s+/);
  const city = parts.findIndex((part) => /[시군]$/.test(part));
  if (city >= 0) return parts.slice(0, city + 1).join(" ");
  const district = parts.findIndex((part) => /구$/.test(part));
  return district >= 0
    ? parts.slice(0, district + 1).join(" ")
    : region || "기타 지역";
}
