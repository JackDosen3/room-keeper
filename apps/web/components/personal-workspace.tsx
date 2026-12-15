"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Save } from "lucide-react";
import { Button } from "./ui/button";
import { scheduleTypes, stages, type Contract, type Schedule } from "@/lib/types";
import { calculateSettlement, completionDate as completedAt, defaultSettlementTerms as defaults, koreanMonth as monthKey, readSettlementTerms, type SettlementTerms as Settlement } from "@/lib/settlement";

type PersonalContract = Contract & {
  assigneeId?: string;
  signedAt?: string | null;
  updatedAt?: string;
  createdAt?: string;
};
type PersonalSchedule = Schedule & { assigneeId?: string };
type PersonalResponse = {
  user: { id: string; name: string } & Settlement;
  contracts: PersonalContract[];
  schedules: PersonalSchedule[];
};
const won = (value: number | string) => `${Number(value).toLocaleString("ko-KR")}원`;
function dateLabel(value?: string | null) {
  return value
    ? new Date(value).toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "미등록";
}
function escapeHtml(value: unknown) {
  return String(value).replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );
}
function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${(/^\s*[=+\-@]|^[\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}

export function PersonalWorkspace({
  userId,
  userName,
  contracts,
  schedules,
  demo,
  canEdit = true,
}: {
  userId: string;
  userName: string;
  contracts: Contract[];
  schedules: Schedule[];
  demo: boolean;
  canEdit?: boolean;
}) {
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const [personal, setPersonal] = useState<PersonalResponse | null>(null);
  const [terms, setTerms] = useState<Settlement>(defaults);
  const [savedTerms, setSavedTerms] = useState<Settlement>(defaults);
  const [loading, setLoading] = useState(!demo);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setPersonal(null);
    setTerms(defaults);
    setSavedTerms(defaults);
    setError("");
    setLoading(!demo);
    if (demo) {
      try {
        const raw = localStorage.getItem(`roomkeeper-settlement-${userId}`);
        const parsed = raw ? JSON.parse(raw) : defaults;
        const value = readSettlementTerms(parsed);
        setTerms(value);
        setSavedTerms(value);
      } catch {
        setError("저장된 정산 조건을 불러오지 못했습니다. 다시 입력해 주세요.");
      }
      return;
    }
    void fetch("/api/personal", { credentials: "include", cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("개인 업무 정보를 불러오지 못했습니다.");
        return (await res.json()) as PersonalResponse;
      })
      .then((data) => {
        if (!active) return;
        const value = readSettlementTerms(data.user);
        setPersonal(data);
        setTerms(value);
        setSavedTerms(value);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "조회 오류");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [demo, userId]);

  const ownContracts: PersonalContract[] = demo
    ? (contracts as PersonalContract[]).filter((c) =>
        (c.assigneeId || c.property.assigneeId) === userId,
      )
    : personal?.contracts || [];
  const ownSchedules = demo
    ? (schedules as PersonalSchedule[]).filter((s) => !s.assigneeId || s.assigneeId === userId)
    : personal?.schedules || [];
  const monthSchedules = ownSchedules
    .filter((s) => monthKey(s.startsAt) === month)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  let calculationError = "";
  let calculation: ReturnType<typeof calculateSettlement<PersonalContract>> = { completed: [], commissionTotal: 0, incentive: 0, payable: 0 };
  try {
    calculation = calculateSettlement(ownContracts, month, terms);
  } catch (e) {
    calculationError = e instanceof Error ? e.message : "정산 정보를 확인해 주세요.";
  }
  const { completed, commissionTotal, incentive, payable } = calculation;
  const missingCompletionDate = ownContracts.filter((c) => c.stage === "COMPLETED" && !completedAt(c)).length;
  const changed = JSON.stringify(terms) !== JSON.stringify(savedTerms);
  const unavailable = loading || saving || (!demo && !personal);
  const exportDisabled = unavailable || changed || !month || !!calculationError;

  async function save() {
    if (!canEdit) return;
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const submitted = readSettlementTerms(terms);
      let stored = submitted;
      if (demo) {
        localStorage.setItem(`roomkeeper-settlement-${userId}`, JSON.stringify(submitted));
      } else {
        const res = await fetch("/api/personal/settlement", {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(submitted),
        });
        if (!res.ok) throw new Error("정산 조건을 저장하지 못했습니다.");
        stored = readSettlementTerms(await res.json());
      }
      setTerms(stored);
      setSavedTerms(stored);
      setMessage("정산 조건을 저장했습니다.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장 오류");
    } finally {
      setSaving(false);
    }
  }
  function exportCsv() {
    const rows: unknown[][] = [
      ["직원 정산서", userName, month],
      ["기본급", terms.baseSalary],
      ["완료 계약 중개보수 합계", commissionTotal],
      ["성과급 비율 (%)", terms.commissionRate],
      ["성과급", incentive],
      ["공제액", terms.deductionAmount],
      ["정산 금액", payable],
      ["완료일 미등록으로 집계에서 제외된 계약 (전체)", missingCompletionDate],
      [],
      ["계약 매물", "고객", "잔금 완료일", "중개보수"],
      ...completed.map((c) => [c.property.title, c.customer.name, dateLabel(completedAt(c)), Number(c.commission)]),
    ];
    const blob = new Blob(["\uFEFF", rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `정산서_${userName.replace(/[\\/:*?"<>|]/g, "_")}_${month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportPdf() {
    setError("");
    const printWindow = window.open("", "_blank", "width=900,height=900");
    if (!printWindow) {
      setError("팝업을 허용한 후 PDF 저장을 다시 눌러 주세요.");
      return;
    }
    const summaries: [string, string][] = [
      ["기본급", won(terms.baseSalary)],
      ["완료 계약 중개보수 합계", won(commissionTotal)],
      ["성과급 비율", `${terms.commissionRate}%`],
      ["성과급", won(incentive)],
      ["공제액", won(terms.deductionAmount)],
      ["정산 금액", won(payable)],
    ];
    printWindow.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escapeHtml(userName)} ${escapeHtml(month)} 정산서</title><style>body{font-family:Arial,sans-serif;color:#172033;padding:32px;font-size:13px}h1{font-size:24px}h2{margin-top:32px;font-size:17px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:12px;border:1px solid #ddd;text-align:left}th{background:#f5f7f8}p{line-height:1.7}button{padding:12px 20px;cursor:pointer}@media print{button{display:none}body{padding:0}@page{size:A4;margin:18mm}}</style></head><body><button id="print">인쇄 / PDF로 저장</button><h1>직원 정산서</h1><p>직원: ${escapeHtml(userName)}<br>정산 월: ${escapeHtml(month)} (한국 시간 기준)</p><table>${summaries.map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join("")}</table><p>정산 금액 = 기본급 + 완료 계약 중개보수 합계 × 성과급 비율 − 공제액</p><h2>해당 월 잔금 완료 계약</h2><table><thead><tr><th>매물</th><th>고객</th><th>잔금 완료일</th><th>중개보수</th></tr></thead><tbody>${completed.length ? completed.map((c) => `<tr><td>${escapeHtml(c.property.title)}</td><td>${escapeHtml(c.customer.name)}</td><td>${escapeHtml(dateLabel(completedAt(c)))}</td><td>${escapeHtml(won(c.commission))}</td></tr>`).join("") : '<tr><td colspan="4">해당 월 완료 계약 없음</td></tr>'}</tbody></table><p>완료일 미등록으로 집계에서 제외된 계약 (전체): ${missingCompletionDate}건<br>입력한 급여 조건에 따른 업무용 정산서입니다. 과거 월에도 현재 저장된 조건이 적용됩니다.</p></body></html>`);
    printWindow.document.close();
    printWindow.opener = null;
    printWindow.document.getElementById("print")?.addEventListener("click", () => printWindow.print());
    printWindow.focus();
    printWindow.print();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-xl font-bold">{userName}님의 개인 업무</h2><p className="mt-1 text-sm text-slate-500">내 일정과 담당 계약, 월별 급여 정산을 확인하세요.</p></div>
        <label className="field">정산 월<input aria-label="정산 월" className="input" type="month" value={month} required onChange={(e) => setMonth(e.target.value)} /></label>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {calculationError && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">{calculationError}</p>}
      {message && <p role="status" className="text-sm text-primary">{message}</p>}
      {loading && <p role="status" className="text-sm text-slate-500">개인 업무 정보를 불러오는 중입니다.</p>}
      <section className="card p-6">
        <h3 className="section-title">급여 조건 및 정산서</h3>
        <p className="mt-2 text-sm text-slate-500">기본급 + 해당 월 완료 계약의 중개보수 × 성과급 비율 − 공제액으로 계산합니다.</p>
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div className="grid gap-4 sm:grid-cols-3">
            {([
              ["baseSalary", "기본급 (원)", Number.MAX_SAFE_INTEGER, 1],
              ["commissionRate", "성과급 비율 (%)", 100, 0.01],
              ["deductionAmount", "공제액 (원)", Number.MAX_SAFE_INTEGER, 1],
            ] as const).map(([key, label, max, step]) => <label className="field" key={key}>{label}<input className="input" type="number" min="0" max={max} step={step} value={terms[key]} required disabled={unavailable || !canEdit} onChange={(e) => { setTerms({ ...terms, [key]: Number(e.target.value) }); setMessage(""); }} /></label>)}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3"><Button disabled={unavailable || !canEdit || !changed} type="submit"><Save size={16} />조건 저장</Button>{changed && <span className="text-xs text-amber-700">조건을 저장한 후 정산서를 내보낼 수 있습니다.</span>}</div>
        </form>
        <dl className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-5 sm:grid-cols-3">
          <div><dt className="text-sm text-slate-500">완료 계약 {completed.length}건 중개보수</dt><dd className="mt-2 text-lg font-semibold">{won(commissionTotal)}</dd></div>
          <div><dt className="text-sm text-slate-500">성과급</dt><dd className="mt-2 text-lg font-semibold">{won(incentive)}</dd></div>
          <div><dt className="text-sm text-slate-500">정산 금액</dt><dd className="mt-2 text-xl font-bold text-primary">{won(payable)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-slate-500">잔금 완료 처리일 기준으로 집계하며, 이전 계약은 등록된 잔금일을 사용합니다. 완료일이 없는 계약은 집계에서 제외됩니다. 정산 조건은 직원별로 저장되며 과거 월에도 현재 조건이 적용됩니다.</p>
        {missingCompletionDate > 0 && <p className="mt-2 text-sm text-amber-700">완료일이 없는 계약 {missingCompletionDate}건은 정산 집계에서 제외됐습니다. 계약의 잔금일을 확인해 주세요.</p>}
        <div className="mt-4 flex flex-wrap gap-3"><Button variant="outline" disabled={exportDisabled} onClick={exportCsv}><Download size={16} />엑셀용 CSV</Button><Button variant="outline" disabled={exportDisabled} onClick={exportPdf}><FileText size={16} />PDF 저장 / 인쇄</Button></div>
        <p className="mt-2 text-xs text-slate-500">PDF는 인쇄 창에서 ‘PDF로 저장’을 선택하세요.</p>
      </section>
      <section className="card p-6">
        <h3 className="section-title">{month} 내 일정</h3>
        <div className="mt-4 space-y-3">{monthSchedules.map((s) => <div key={s.id} className="flex flex-wrap justify-between gap-2 rounded-lg border p-4"><div><span className="badge bg-emerald-50 text-primary">{scheduleTypes[s.type] || s.type}</span><span className="ml-3 text-sm font-medium">{s.title}</span></div><p className="text-sm text-slate-500">{dateLabel(s.startsAt)}</p></div>)}{!monthSchedules.length && <p className="py-4 text-sm text-slate-500">해당 월에 등록된 내 일정이 없습니다.</p>}</div>
      </section>
      <section className="card overflow-hidden">
        <h3 className="section-title p-6">내 담당 계약 전체 · {ownContracts.length}건</h3>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-6 py-3">매물</th><th className="px-6 py-3">고객</th><th className="px-6 py-3">진행 단계</th><th className="px-6 py-3">중개보수</th><th className="px-6 py-3">잔금일</th></tr></thead><tbody>{ownContracts.map((c) => <tr className="border-t" key={c.id}><td className="px-6 py-4 font-medium">{c.property.title}</td><td className="px-6 py-4">{c.customer.name}</td><td className="px-6 py-4">{stages[c.stage] || c.stage}</td><td className="px-6 py-4">{won(c.commission)}</td><td className="px-6 py-4">{dateLabel(c.balanceAt)}</td></tr>)}</tbody></table></div>
        {!ownContracts.length && <p className="px-6 pb-6 text-sm text-slate-500">담당 계약이 없습니다.</p>}
      </section>
    </div>
  );
}
