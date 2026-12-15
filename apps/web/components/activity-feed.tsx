"use client";
import { useEffect, useState } from "react";
import type { DemoState } from "@/lib/demo";
import { categories, dealTypes, statuses, stages, scheduleTypes, customerTypes, directions, bathroomTypes } from "@/lib/types";

export type Activity = {
  id: string;
  entityType: string;
  entityId: string;
  entityTitle: string;
  action: string;
  actorName: string;
  changes: { field: string; before: unknown; after: unknown }[];
  createdAt: string;
};
const fields: Record<string, string> = {
  favorite: "즐겨찾기", title: "이름", name: "이름", category: "매물 유형", dealType: "거래 유형", status: "상태", address: "소재지", region: "지역", detailAddress: "상세주소",
  area: "전용면적", contractArea: "계약면적", price: "매매가", deposit: "보증금", monthlyRent: "임대료", managementFee: "관리비", direction: "방향",
  landlordName: "임대인", landlordPhone: "임대인 연락처", tenantName: "임차인", tenantPhone: "임차인 연락처", listedByTenant: "임차인 중도 퇴실", expiryDate: "만기일",
  buildingKey: "건물 식별자", commonPassword: "공동현관 비밀번호", unitPassword: "세대 비밀번호", insuranceLimit: "보증보험 한도", advertisingChannels: "광고 매체",
  floor: "해당 층", totalFloors: "전체 층수", description: "상세 내용", assigneeId: "담당자", assignee: "담당자", createdByName: "등록자", photos: "사진",
  approvalDate: "사용승인일", premium: "권리금", parkingSpaces: "주차 대수", buildingUse: "건축물 용도", coBrokerage: "공동중개",
  roomCount: "방 개수", bathroomCount: "화장실 개수", bathroomType: "화장실 남녀 구분", isIllegalBuilding: "위반건축물 여부",
  phone: "연락처", type: "유형", regions: "선호 지역", categories: "선호 매물", budgetMin: "최소 예산", budgetMax: "최대 예산", depositMax: "보증금 상한", rentMax: "임대료 상한", areaMin: "최소 면적", areaMax: "최대 면적", notes: "상담 기록", content: "내용",
  startsAt: "시작 시간", endsAt: "종료 시간", reminderMinutes: "알림 (분)", done: "완료 여부", dueAt: "기한", stage: "계약 단계", amount: "계약금액", commission: "중개보수", balanceAt: "잔금일", signedAt: "계약일", propertyId: "매물", customerId: "고객",
  role: "권한", email: "이메일", baseSalary: "기본급", commissionRate: "성과급 비율 (%)", deductionAmount: "공제액", originalName: "첨부 파일", size: "파일 크기",
};
const entities: Record<string, string> = { property: "매물", customer: "고객", contract: "계약", schedule: "일정", task: "업무", user: "직원", settlement: "정산", document: "서류", consultation: "상담" };
const actions: Record<string, string> = { CREATE: "등록", UPDATE: "수정", DELETE: "삭제", NOTE: "상담 기록 추가", UPLOAD: "파일 등록", FAVORITE: "즐겨찾기 변경", ASSIGN: "담당자 변경", create: "등록", update: "수정", delete: "삭제" };
function valueLabel(value: unknown): string {
  if (value == null || value === "") return "미등록";
  if (typeof value === "boolean") return value ? "예" : "아니요";
  if (typeof value === "number") return value.toLocaleString("ko-KR");
  if (Array.isArray(value)) return value.map(valueLabel).join(", ") || "없음";
  if (typeof value === "object") return JSON.stringify(value);
  const labels: Record<string, string> = { ...categories, ...dealTypes, ...statuses, ...stages, ...scheduleTypes, ...customerTypes, ...directions, ...bathroomTypes };
  return labels[String(value)] || String(value);
}
function summarize(field: string, value: unknown, state: DemoState): unknown {
  if (field === "commonPassword" || field === "unitPassword") return value ? "설정됨" : "미등록";
  if (field === "photos") return `${Array.isArray(value) ? value.length : 0}장`;
  if (field === "notes") return Array.isArray(value) ? value.map((n: {content:string;authorName:string}) => `${n.authorName}: ${n.content}`).join("\n") : "없음";
  if (field === "assigneeId") return state.users.find((u) => u.id === value)?.name || value;
  return value ?? null;
}
export function demoChanges(before: DemoState, after: DemoState, actorName: string): Activity[] {
  const logs: Activity[] = [];
  const groups = [ ["properties", "property"], ["customers", "customer"], ["contracts", "contract"], ["schedules", "schedule"], ["tasks", "task"], ["users", "user"] ] as const;
  const ignored = new Set(["id", "officeId", "createdAt", "updatedAt", "assignee", "property", "customer", "histories", "documents", "latitude", "longitude", "isFavorite", "passwordHash", "password", "office", "_count"]);
  for (const [collection, entityType] of groups) {
    const oldRows = before[collection] as unknown as Record<string, unknown>[];
    const newRows = after[collection] as unknown as Record<string, unknown>[];
    for (const id of new Set([...oldRows, ...newRows].map((r) => String(r.id)))) {
      const oldRow = oldRows.find((r) => r.id === id);
      const newRow = newRows.find((r) => r.id === id);
      const changes = [...new Set([...Object.keys(oldRow || {}), ...Object.keys(newRow || {})])]
        .filter((field) => !ignored.has(field) && JSON.stringify(oldRow?.[field] ?? null) !== JSON.stringify(newRow?.[field] ?? null))
        .map((field) => ({ field, before: summarize(field, oldRow?.[field], before), after: summarize(field, newRow?.[field], after) }));
      if (!changes.length) continue;
      const row = newRow || oldRow!;
      logs.push({ id: crypto.randomUUID(), entityType, entityId: id, entityTitle: String(row.title || row.name || (row.property as {title?:string})?.title || entities[entityType]), action: !oldRow ? "CREATE" : !newRow ? "DELETE" : "UPDATE", actorName, changes, createdAt: new Date().toISOString() });
    }
  }
  return logs;
}
export function ActivityFeed({ demo, activities, entityType, entityId, refreshToken = 0 }: { refreshToken?: number; demo: boolean; activities: Activity[]; entityType?: string; entityId?: string }) {
  const [live, setLive] = useState<Activity[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (demo) return;
    let active = true;
    setLoading(true); setError("");
    const query = new URLSearchParams();
    if (entityType) query.set("entityType", entityType);
    if (entityId) query.set("entityId", entityId);
    fetch(`/api/activity?${query}`, { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("변경 이력을 불러오지 못했습니다.");
      return response.json() as Promise<Activity[]>;
    }).then((rows) => { if (active) { setLive(rows); setHasMore(rows.length === 200); } }).catch((e) => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [demo, entityType, entityId, revision, refreshToken]);
  async function loadMore() {
    if (moreLoading || !live.length) return;
    setMoreLoading(true); setError("");
    const query = new URLSearchParams({ cursor: live[live.length - 1].id });
    if (entityType) query.set("entityType", entityType);
    if (entityId) query.set("entityId", entityId);
    try {
      const response = await fetch(`/api/activity?${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error("이전 이력을 불러오지 못했습니다.");
      const additions = await response.json() as Activity[];
      setLive((current) => [...current, ...additions.filter((a) => !current.some((c) => c.id === a.id))]);
      setHasMore(additions.length === 200);
    } catch (e) { setError(e instanceof Error ? e.message : "조회 오류"); }
    finally { setMoreLoading(false); }
  }
  const rows = (demo ? activities : live).filter((a) => (!entityType || a.entityType === entityType) && (!entityId || a.entityId === entityId) && (!filter || a.entityType === filter));
  return <section className="card my-5 p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">변경 이력</h2><div className="flex gap-2">
      {!entityType && <select aria-label="이력 유형" className="input w-28" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">전체 탭</option>{Object.entries(entities).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select>}
      {!demo && <button type="button" className="text-sm text-primary" disabled={loading} onClick={() => setRevision((v) => v+1)}>새로고침</button>}
    </div></div>
    <p className="mb-4 text-xs text-slate-400">기능 추가 이후 기록된 이력입니다. {entityId ? "" : demo ? "최근 500건" : "최신순 표시"}</p>
    {loading && <p className="text-sm text-slate-500">이력을 불러오는 중입니다.</p>}
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {!loading && !error && !rows.length && <p className="text-sm text-slate-400">기록된 변경 이력이 없습니다.</p>}
    <div className="max-h-[600px] space-y-4 overflow-y-auto">{rows.map((a) => <article key={a.id} className="rounded-lg border p-4">
      <div className="flex flex-wrap justify-between gap-2 text-sm"><span><strong>{a.actorName}</strong> · {entities[a.entityType] || a.entityType} {actions[a.action] || a.action}</span><time className="text-xs text-slate-400">{new Date(a.createdAt).toLocaleString("ko-KR", {timeZone:"Asia/Seoul"})}</time></div>
      <p className="mt-1 text-sm font-medium">{a.entityTitle}</p>
      <dl className="mt-3 space-y-2 text-sm">{a.changes.map((c,i) => <div key={i} className="rounded bg-slate-50 p-2"><dt className="mb-1 text-xs text-slate-500">{fields[c.field] || c.field}</dt><dd className="break-words whitespace-pre-wrap"><span className="text-slate-500">{valueLabel(c.before)}</span> → <span>{valueLabel(c.after)}</span></dd></div>)}</dl>
    </article>)}</div>
    {!demo && hasMore && <button type="button" className="mt-4 text-sm text-primary" disabled={moreLoading} onClick={() => void loadMore()}>{moreLoading ? "불러오는 중…" : "이전 이력 더 보기"}</button>}
  </section>;
}
