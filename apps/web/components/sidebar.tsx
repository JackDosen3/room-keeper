"use client";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Map,
  Users,
  Waypoints,
  CalendarDays,
  FileText,
  Calculator,
  ChartNoAxesCombined,
  Settings2,
  ChevronsUpDown,
  PanelLeftClose,
  House,
  HelpCircle,
  UserRound,
  History,
} from "lucide-react";
import { cn } from "@/lib/utils";
export const navigation = [
  { id: "", name: "대시보드", icon: LayoutDashboard },
  { id: "properties", name: "매물관리", icon: Building2 },
  { id: "map", name: "매물지도", icon: Map },
  { id: "customers", name: "고객관리", icon: Users },
  { id: "matching", name: "자동매칭", icon: Waypoints },
  { id: "calendar", name: "일정관리", icon: CalendarDays },
  { id: "contracts", name: "계약관리", icon: FileText },
  { id: "personal", name: "내 업무 · 정산", icon: UserRound },
  { id: "activity", name: "변경 이력", icon: History },
  { id: "tools", name: "업무도구", icon: Calculator },
  { id: "revenue", name: "매출관리", icon: ChartNoAxesCombined },
  { id: "office", name: "사무실 관리", icon: Settings2 },
];
export function Sidebar({
  active,
  officeName,
  userName,
  onHelp,
  mobile,
  onClose,
}: {
  active: string;
  officeName: string;
  userName: string;
  onHelp: () => void;
  mobile: boolean;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-30 bg-slate-950/30 lg:hidden",
          !mobile && "hidden",
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[244px] flex-col border-r border-slate-800 bg-[#19283f] text-white transition-transform lg:translate-x-0",
          mobile ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Link
          href="/"
          className="flex h-[86px] items-center gap-2.5 px-7 text-[25px] font-extrabold tracking-[-1px] text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <House size={23} strokeWidth={2.5} />
          </span>
          room<span className="-ml-2 text-primary">keeper</span>
        </Link>
        <div className="mx-4 mb-7 flex items-center gap-3 rounded-xl border border-slate-600/50 bg-white/5 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-teal-300">
            <Building2 size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">
              {officeName.replace(" 공인중개사사무소", "")}
            </div>
            <div className="mt-0.5 text-xs text-slate-300">
              공인중개사사무소
            </div>
          </div>
          <ChevronsUpDown size={15} className="text-slate-400" />
        </div>
        <div className="mb-3 px-7 text-[11px] font-semibold tracking-[1.6px] text-slate-400">
          WORKSPACE
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {navigation.map(({ id, name, icon: Icon }) => (
            <Link
              key={id}
              href={id ? `/${id}` : "/"}
              onClick={onClose}
              aria-current={active === id ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors",
                active === id
                  ? "bg-primary text-white shadow-md"
                  : "text-slate-300 hover:bg-white/10 hover:text-white",
                id === "office" && "!mt-6 border-t border-slate-700",
              )}
            >
              <Icon size={19} strokeWidth={active === id ? 2.2 : 1.7} />
              {name}
              {id === "matching" && (
                <span
                  aria-hidden="true"
                  className="ml-auto rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-primary"
                >
                  SMART
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mx-4 my-4 rounded-xl bg-white/5 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <HelpCircle size={17} /> 더 편리한 중개 업무
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-300">
            룸키퍼 사용이 처음이신가요?
            <br />
            주요 기능을 확인해 보세요.
          </p>
          <button
            onClick={onHelp}
            className="mt-2 text-xs font-semibold text-primary underline underline-offset-4"
          >
            사용 가이드 보기
          </button>
        </div>
        <div className="flex items-center gap-3 border-t border-slate-700 px-6 py-5">
          <span className="avatar">{userName.slice(0, 1)}</span>
          <div className="flex-1">
            <div className="text-sm font-semibold">{userName}</div>
            <div className="text-xs text-slate-400">함께 만드는 좋은 거래</div>
          </div>
          <button
            className="text-slate-400 lg:hidden"
            onClick={onClose}
            aria-label="메뉴 닫기"
          >
            <PanelLeftClose size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}
