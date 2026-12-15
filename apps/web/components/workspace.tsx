"use client";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Building2,
  Users,
  FileCheck2,
  Wallet,
  Plus,
  Search,
  Bell,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  Clock3,
  MoreHorizontal,
  Menu,
  SlidersHorizontal,
  Download,
  Check,
  X,
  TrendingUp,
  CircleCheck,
  MapPin,
  ArrowUpRight,
  LayoutGrid,
  List,
  Sparkles,
  LogOut,
  Loader2,
  FileText,
  Trash2,
  Star,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import { Sidebar, navigation } from "./sidebar";
import { Button } from "./ui/button";
import { Dialog, DialogContent } from "./ui/dialog";
import { PropertyFields } from "./property-fields";
import { PropertyMap } from "./property-map";
import { PropertyPhoto, PropertyGallery } from "./property-photo";
import { PersonalWorkspace } from "./personal-workspace";
import { ActivityFeed, demoChanges, type Activity } from "./activity-feed";
import { initialDemo, uid, type DemoState } from "@/lib/demo";
import { readDemo, writeDemo } from "@/lib/demo-storage";
import {
  type Property,
  type Customer,
  type Contract,
  type Schedule,
  type Task,
  categories,
  dealTypes,
  directions,
  advertisingChannels,
  bathroomTypes,
  parentRegion,
  statuses,
  customerTypes,
  stages,
  scheduleTypes,
  roles,
  money,
  price,
} from "@/lib/types";
import { cn } from "@/lib/utils";
const Calendar = dynamic(() => import("./calendar"), {
  ssr: false,
  loading: () => (
    <div className="p-10 text-center text-slate-400">
      달력을 불러오는 중입니다.
    </div>
  ),
});
type Dashboard = {
  recentProperties: Property[];
  stages: { stage: string; _count: number }[];
  tasks: Task[];
  totalProperties: number;
  totalCustomers: number;
  vacantProperties: number;
  schedules: Schedule[];
};
type Modal =
  | "representative"
  | "property"
  | "customer"
  | "schedule"
  | "contract"
  | "member"
  | "task"
  | "login"
  | "register"
  | "guide"
  | null;
async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch("/api/" + path, {
    method,
    headers: body && !form ? { "content-type": "application/json" } : {},
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "요청에 실패했습니다." }));
    throw new Error(
      typeof error.message === "string"
        ? error.message
        : JSON.stringify(error.message || error),
    );
  }
  return response.json();
}
function Badge({ value }: { value: string }) {
  return (
    <span
      className={cn(
        "badge",
        value === "VACANT" || value === "COMPLETED"
          ? "bg-emerald-50 text-emerald-700"
          : value === "NEGOTIATING" || value === "INTERIM"
            ? "bg-amber-50 text-amber-700"
            : "bg-blue-50 text-blue-600",
      )}
    >
      {statuses[value] || stages[value] || value}
    </span>
  );
}
function Field({
  name,
  label,
  type = "text",
  required = false,
  defaultValue,
  options,
  min,
  step,
  disabled = false,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number;
  options?: Record<string, string>;
  min?: string;
  step?: string;
  disabled?: boolean;
}) {
  return (
    <label className="field">
      {label}
      {options ? (
        <select
          className="input"
          aria-label={label}
          disabled={disabled}
          name={name}
          defaultValue={defaultValue}
          required={required}
        >
          {!required && <option value="">선택 안 함</option>}
          {Object.entries(options).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      ) : (
        <input
          className="input"
          name={name}
          type={type}
          disabled={disabled}
          min={min}
          step={step}
          required={required}
          defaultValue={defaultValue}
        />
      )}
    </label>
  );
}
function Empty({ text = "등록된 데이터가 없습니다." }: { text?: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 py-10 text-sm text-slate-400">
      <Building2 size={28} strokeWidth={1.2} />
      {text}
    </div>
  );
}
const shortTime = (date: string) =>
  new Date(date).toLocaleTimeString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
const dayLabel = (date: string) =>
  new Date(date).toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "long",
  });
const isToday = (date: string) =>
  new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }) ===
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
const descriptions: Record<string, string> = {
  "": "오늘도 좋은 거래를 만드는 하루, 룸키퍼와 함께 시작하세요.",
  properties: "우리 사무실의 모든 매물, 한눈에 확인하고 관리하세요.",
  map: "위치를 중심으로 매물을 탐색하고 새로운 기회를 발견하세요.",
  customers: "고객의 니즈를 기록하고, 신뢰를 쌓아가세요.",
  matching: "고객의 조건에 꼭 맞는 매물을 더 빠르게 찾아보세요.",
  calendar: "중요한 약속부터 잔금일까지, 놓치지 않고 관리하세요.",
  contracts: "첫 상담부터 잔금까지, 거래의 모든 과정을 기록하세요.",
  tools: "복잡한 계산은 간단하게, 의사결정은 정확하게.",
  revenue: "중개 성과와 매출의 흐름을 한눈에 확인하세요.",
  office: "함께 일하는 동료와 사무실의 업무를 관리하세요.",
  personal: "내 일정과 담당 계약을 확인하고 월별 정산서를 내려받으세요.",
  activity: "누가 어떤 내용을 수정했는지 변경 전후를 확인하세요.",
};
export function Workspace({ section }: { section: string }) {
  const [data, setData] = useState<DemoState | null>(null);
  const [demo, setDemo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [summary, setSummary] = useState<Dashboard | null>(null);
  const [representativeVerified, setRepresentativeVerified] = useState(false);
  const [contractPropertyId, setContractPropertyId] = useState("");
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [dealFilter, setDealFilter] = useState("");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [coBrokerageOnly, setCoBrokerageOnly] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [activityRevision, setActivityRevision] = useState(0);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [grid, setGrid] = useState(false);
  const [notice, setNotice] = useState(false);
  const [showPyeong, setShowPyeong] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null,
  );
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null,
  );
  const [selectedContract, setSelectedContract] = useState<Contract | null>(
    null,
  );
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(
    null,
  );
  const [matchCustomer, setMatchCustomer] = useState("");
  const [matches, setMatches] = useState<
    {
      property: Property;
      score: number;
      reasons?: { label: string; pass: boolean }[];
    }[]
  >([]);
  const [matching, setMatching] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [salePrice, setSalePrice] = useState(1500000000);
  const [deposit, setDeposit] = useState(100000000);
  const [rent, setRent] = useState(5000000);
  const [commissionBase, setCommissionBase] = useState(800000000);
  const [rate, setRate] = useState(0.4);
  const notify = (s: string) => {
    setToast(s);
  };
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!representativeVerified) return;
    const timer = setTimeout(
      () => {
        setRepresentativeVerified(false);
        if (!demo) setData((d) => (d ? { ...d, revenues: [] } : d));
      },
      15 * 60 * 1000,
    );
    return () => clearTimeout(timer);
  }, [representativeVerified, demo]);
  const saveDemo = async (next: DemoState, logs = activities) => {
    await writeDemo(next, logs);
    setData(next);
    setActivities(logs);
  };
  async function loadLive(currentYear = year) {
    setLoading(true);
    setError("");
    try {
      const user = await api<
        DemoState["user"] & { representativeVerified: boolean }
      >("auth/me");
      const verification = { verified: user.representativeVerified };
      setRepresentativeVerified(verification.verified);
      const [
        props,
        customers,
        contracts,
        schedules,
        dashboard,
        office,
        revenues,
      ] = await Promise.all([
        api<{ items: Property[]; total: number }>(
          `properties?page=${page}&q=${encodeURIComponent(search)}${category ? "&category=" + category : ""}${status ? "&status=" + status : ""}${dealFilter ? "&dealType=" + dealFilter : ""}${favoriteOnly ? "&favorites=true" : ""}${coBrokerageOnly ? "&coBrokerage=true" : ""}`,
        ),
        api<Customer[]>("customers"),
        api<Contract[]>("contracts"),
        api<Schedule[]>("schedules"),
        api<Dashboard>("dashboard"),
        verification.verified
          ? api<{ users: DemoState["users"] }>("office")
          : api<DemoState["users"]>("office/members").then((users) => ({ users })),
        verification.verified
          ? api<{ month: number; amount: string }[]>(
              `revenues?year=${currentYear}`,
            )
          : Promise.resolve([]),
      ]);
      setData({
        user,
        properties: props.items,
        customers,
        contracts,
        schedules,
        tasks: dashboard.tasks,
        users: office.users,
        revenues: revenues.map((r) => Number(r.amount)),
      });
      setTotal(props.total);
      setSummary(dashboard);
      setDemo(false);
      localStorage.setItem("roomkeeper-mode", "live");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "데이터를 불러오지 못했습니다.",
      );
      throw e;
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    void (async () => {
      let d = initialDemo();
      let logs: Activity[] = [];
      try {
        const saved = await readDemo();
        if (saved) { d = saved.data; logs = saved.activities; }
        else {
          const cached = localStorage.getItem("roomkeeper-demo-v1");
          if (cached) {
            d = JSON.parse(cached);
            logs = JSON.parse(localStorage.getItem("roomkeeper-activity-v1") || "[]");
            await writeDemo(d, logs);
            localStorage.removeItem("roomkeeper-demo-v1");
            localStorage.removeItem("roomkeeper-activity-v1");
          }
        }
        d.properties = d.properties.map((p) => ({ ...p, dealType: p.dealType === "LEASE" ? "MONTHLY" : p.dealType }));
        d.customers = d.customers.map((c) => ({ ...c, dealType: c.dealType === "LEASE" ? "MONTHLY" : c.dealType }));
        d.schedules = d.schedules.map((s) => ({...s, assigneeId: s.assigneeId || d.user.id, assignee: s.assignee || {name:d.user.name} }));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "데모를 불러오지 못했습니다.");
      }
      if (!active) return;
      setActivities(logs);
      setData(d);
      if (localStorage.getItem("roomkeeper-mode") === "live") {
        setData({...d, properties:[],customers:[],contracts:[],schedules:[],tasks:[],users:[],revenues:Array(12).fill(0)});
        setDemo(false);
        void loadLive().catch(() => setModal("login"));
      }
    })();
    return () => { active = false; };
    // Initial session restoration happens once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (demo) return;
    const timer = setTimeout(() => void loadLive().catch(() => {}), 350);
    return () =>
      clearTimeout(
        timer,
      ); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [search, category, status, page, year, dealFilter, favoriteOnly, coBrokerageOnly]);
  useEffect(() => {
    setSearch("");
    setCategory("");
    setDealFilter("");
    setFavoriteOnly(false);
    setCoBrokerageOnly(false);
    setStatus("");
    setPage(1);
  }, [section]);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "작업에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  };
  const mutate = async (
    path: string,
    method: string,
    body: unknown,
    change: (d: DemoState) => DemoState,
    message = "저장했습니다.",
  ) => {
    if (!data) return;
    if (demo) {
      const next = change(data);
      const additions = demoChanges(data, next, data.user.name);
      const logs = [...additions, ...activities].slice(0, 500);
      await saveDemo(next, logs);
    }
    else await api(path, method, body);
    if (!demo) await loadLive();
    setActivityRevision((v) => v + 1);
    notify(message);
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const raw = Object.fromEntries(formData);
    const str = (key: string) => String(raw[key] || "");
    const num = (key: string) => Number(raw[key] || 0);
    await run(async () => {
      if (modal === "representative") {
        if (!demo) {
          await api("auth/representative", "POST", {
            password: str("password"),
          });
          await loadLive();
        }
        setRepresentativeVerified(true);
        setModal(null);
        notify(
          demo
            ? "대표 화면을 체험합니다."
            : "대표 인증을 완료했습니다. 15분간 유효합니다.",
        );
        return;
      }
      if (modal === "login" || modal === "register") {
        await api(`auth/${modal}`, "POST", raw);
        await loadLive();
        setModal(null);
        notify("사무실에 연결했습니다.");
        return;
      }
      if (modal === "property") {
        if (raw.photosReadPending === "true")
          throw new Error("사진을 불러온 후 저장해 주세요.");
        if (raw.buildingLookupPending === "true")
          throw new Error("건물 정보 확인 후 저장해 주세요.");
        const body = {
          title: str("title"),
          category: str("category"),
          dealType: str("dealType"),
          address: str("address"),
          region: str("region"),

          buildingKey: str("buildingKey"),
          detailAddress: str("detailAddress"),
          approvalDate: str("approvalDate") || null,
          premium: str("category") === "RETAIL" ? num("premium") : 0,
          parkingSpaces: str("parkingSpaces") ? num("parkingSpaces") : null,
          roomCount: str("roomCount") ? num("roomCount") : null,
          bathroomCount: str("bathroomCount") ? num("bathroomCount") : null,
          bathroomType: (str("bathroomType") || null) as Property["bathroomType"],
          isIllegalBuilding: str("isIllegalBuilding") === "" ? null : str("isIllegalBuilding") === "true",
          buildingUse: str("buildingUse"),
          coBrokerage: raw.coBrokerage === "on",
          photos: JSON.parse(str("photos") || "[]") as string[],
          listedByTenant: raw.listedByTenant === "on",
          advertisingChannels: formData
            .getAll("advertisingChannels")
            .map(String),
          ...(str("insuranceLimit")
            ? { insuranceLimit: num("insuranceLimit") }
            : {}),
          area: num("area"),
          ...(str("contractArea") ? { contractArea: num("contractArea") } : {}),
          ...(str("floor") ? { floor: num("floor") } : {}),
          ...(str("totalFloors") ? { totalFloors: num("totalFloors") } : {}),
          price: num("price"),
          deposit: num("deposit"),
          monthlyRent: num("monthlyRent"),
          managementFee: num("managementFee"),
          direction: str("direction"),
          landlordName: str("landlordName"),
          landlordPhone: str("landlordPhone"),
          tenantName: str("tenantName"),
          tenantPhone: str("tenantPhone"),
          ...(str("expiryDate") ? { expiryDate: str("expiryDate") } : {}),
          commonPassword: str("commonPassword"),
          unitPassword: str("unitPassword"),
          description: str("description"),
        };
        if (!body.address || !body.region)
          throw new Error("주소 검색에서 소재지를 선택해 주세요.");
        if (body.contractArea != null && body.contractArea < body.area)
          throw new Error("계약 면적은 전용 면적 이상이어야 합니다.");
        const updated = {
          ...editingProperty,
          ...body,
          expiryDate: body.listedByTenant ? body.expiryDate : undefined,
          insuranceLimit:
            body.dealType === "JEONSE" ? body.insuranceLimit : undefined,
          latitude:
            editingProperty?.address === body.address
              ? editingProperty.latitude
              : null,
          longitude:
            editingProperty?.address === body.address
              ? editingProperty.longitude
              : null,
          id: editingProperty?.id || uid(),
          status: editingProperty?.status || "VACANT",
          createdAt: editingProperty?.createdAt || new Date().toISOString(),
          createdByName: editingProperty?.createdByName || data.user.name,
          assigneeId: editingProperty?.assigneeId || data.user.id,
          assignee: editingProperty?.assignee || { name: data.user.name },
        };
        await mutate(
          editingProperty ? `properties/${editingProperty.id}` : "properties",
          editingProperty ? "PATCH" : "POST",
          body,
          (d) => ({
            ...d,
            properties: [
              updated,
              ...d.properties
                .filter((p) => p.id !== updated.id)
                .map((p) =>
                  (p.buildingKey || p.address) === body.buildingKey
                    ? { ...p, commonPassword: body.commonPassword }
                    : p,
                ),
            ],
          }),
        );
        setEditingProperty(null);
      } else if (modal === "customer") {
        const body = {
          name: str("name"),
          phone: str("phone"),
          type: str("type"),
          regions: str("regions")
            .split(",")
            .map((r) => r.trim())
            .filter(Boolean),
          categories: str("category") ? [str("category")] : [],
          ...(str("dealType") ? { dealType: str("dealType") } : {}),
          ...(str("budgetMax") ? { budgetMax: num("budgetMax") } : {}),
          ...(str("depositMax") ? { depositMax: num("depositMax") } : {}),
          ...(str("rentMax") ? { rentMax: num("rentMax") } : {}),
          ...(str("areaMin") ? { areaMin: num("areaMin") } : {}),
        };
        await mutate("customers", "POST", body, (d) => ({
          ...d,
          customers: [
            {
              ...body,
              id: uid(),
              notes: [],
              assigneeId: d.user.id,
              assignee: { name: d.user.name },
            },
            ...d.customers,
          ],
        }));
      } else if (modal === "schedule") {
        const body = {
          title: str("title"),
          type: str("type"),
          assigneeId: str("assigneeId") || editingSchedule?.assigneeId || data.user.id,
          startsAt: new Date(str("startsAt") + "+09:00").toISOString(),
          endsAt: new Date(str("endsAt") + "+09:00").toISOString(),
          reminderMinutes: num("reminderMinutes"),
        };
        if (body.endsAt <= body.startsAt)
          throw new Error("종료 시간을 확인해 주세요.");
        await mutate(editingSchedule ? `schedules/${editingSchedule.id}` : "schedules", editingSchedule ? "PATCH" : "POST", body, (d) => ({
          ...d,
          schedules: [...d.schedules.filter((s) => s.id !== editingSchedule?.id), {
            ...body, id: editingSchedule?.id || uid(),
            assignee: { name: d.users.find((u) => u.id === body.assigneeId)?.name || d.user.name },
          }],
        }));
        setEditingSchedule(null);
      } else if (modal === "task") {
        const body = { title: str("title"), dueAt: new Date().toISOString() };
        await mutate("tasks", "POST", body, (d) => ({
          ...d,
          tasks: [...d.tasks, { ...body, id: uid(), done: false }],
        }));
      } else if (modal === "contract") {
        const body = {
          propertyId: str("propertyId"),
          assigneeId: str("assigneeId") || data.user.id,
          customerId: str("customerId"),
          amount: num("amount"),
          commission: num("commission"),
          coBrokerage: raw["coBrokerage"] === "true",
          ...(str("insuranceLimit")
            ? { insuranceLimit: num("insuranceLimit") }
            : {}),
          ...(str("balanceAt")
            ? {
                balanceAt: new Date(
                  str("balanceAt") + "T12:00:00+09:00",
                ).toISOString(),
              }
            : {}),
        };
        await mutate("contracts", "POST", body, (d) => ({
          ...d,
          contracts: [
            {
              ...body,
              insuranceLimit:
                body.insuranceLimit ??
                d.properties.find((p) => p.id === body.propertyId)
                  ?.insuranceLimit,
              id: uid(),
              property: d.properties.find((p) => p.id === body.propertyId)!,
              customer: d.customers.find((c) => c.id === body.customerId)!,
              signedAt: new Date().toISOString(),
              createdAt: new Date().toISOString(),
              stage: "PRELIMINARY",
              documents: [],
              histories: [
                {
                  id: uid(),
                  toStage: "PRELIMINARY",
                  actorName: d.user.name,
                  createdAt: new Date().toISOString(),
                },
              ],
            },
            ...d.contracts,
          ],
          properties: d.properties.map((p) =>
            p.id === body.propertyId ? { ...p, status: "NEGOTIATING" } : p,
          ),
        }));
      } else if (modal === "member") {
        await mutate("office/users", "POST", raw, (d) => ({
          ...d,
          users: [
            ...d.users,
            {
              id: uid(),
              name: str("name"),
              email: str("email"),
              role: str("role"),
              officeId: d.user.officeId,
            },
          ],
        }));
      }
      setModal(null);
    });
  }
  async function match(id: string) {
    setMatchCustomer(id);
    if (!data || !id) {
      setMatches([]);
      return;
    }
    setMatching(true);
    try {
      if (!demo) {
        const result = await api<{ items: typeof matches }>(
          `matching/customer/${id}`,
        );
        setMatches(result.items);
      } else {
        const c = data.customers.find((c) => c.id === id)!;
        const { scoreMatch } = await import("./scoring");
        setMatches(
          data.properties
            .filter(
              (p) =>
                p.status === "VACANT" &&
                (!c.dealType || p.dealType === c.dealType),
            )
            .map((p) => ({ property: p, ...scoreMatch(c, p) }))
            .sort((a, b) => b.score - a.score),
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "매칭 실패");
    } finally {
      setMatching(false);
    }
  }
  async function openCustomer(c: Customer) {
    setSelectedCustomer(c);
    if (!demo)
      await run(async () => {
        setSelectedCustomer(await api<Customer>(`customers/${c.id}`));
      });
  }
  const open = (value: Modal) => {
    setError("");
    if (value === "property") setEditingProperty(null);
    if (value === "schedule") setEditingSchedule(null);
    if (value === "contract")
      setContractPropertyId(
        data?.properties.find((p) => p.status === "VACANT")?.id || "",
      );
    setModal(value);
  };
  const todaySchedules =
    (!demo && summary
      ? summary.schedules
      : data?.schedules.filter((s) => isToday(s.startsAt))) || [];
  const title =
    navigation.find((n) => n.id === section)?.name ||
    "페이지를 찾을 수 없습니다";
  const stageCount = (stage: string) =>
    !demo && summary
      ? summary.stages.find((s) => s.stage === stage)?._count || 0
      : data?.contracts.filter((c) => c.stage === stage).length || 0;
  const filteredProperties = (data?.properties || []).filter(
    (p) =>
      (!category || p.category === category) &&
      (!status || p.status === status) &&
      (!dealFilter || p.dealType === dealFilter) &&
      (!favoriteOnly || p.isFavorite) &&
      (!coBrokerageOnly || p.coBrokerage) &&
      (!demo || `${p.title} ${p.address} ${p.region}`.includes(search.trim())),
  );
  const toggleFavorite = async (p: Property) => {
    const isFavorite = !p.isFavorite;
    await mutate(`properties/${p.id}/favorite`, "PATCH", { favorite: isFavorite }, (d) => ({
      ...d, properties: d.properties.map((item) => item.id === p.id ? { ...item, isFavorite } : item),
    }), isFavorite ? "즐겨찾기에 추가했습니다." : "즐겨찾기를 해제했습니다.");
    if (selectedProperty?.id === p.id) setSelectedProperty({ ...selectedProperty, isFavorite });
  };
  const canWrite = data?.user.role !== "INTERN";
  const propertyTable = (items: Property[], compact = false) => (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr>
            <th>매물명 / 소재지</th>
            <th>유형</th>
            <th>거래 / 가격</th>
            <th>면적</th>
            <th>상태</th>
            {!compact && <th>담당자</th>}
            <th className="relative">
              <span className="sr-only">상세 보기</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr
              key={p.id}
              className="group cursor-pointer hover:bg-slate-50"
              onClick={() => setSelectedProperty(p)}
            >
              <td>
                <div className="flex items-center gap-3">
                  <PropertyPhoto
                    category={p.category}
                    photos={p.photos}
                    className="h-16 w-20 rounded-lg sm:h-[72px] sm:w-24"
                  />
                  <div>
                    <button
                      className="font-semibold text-slate-700 hover:text-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProperty(p);
                      }}
                    >
                      {p.title}
                    </button>
                    <p className="mt-1 text-xs text-slate-500">
                      {p.region} · {p.address} {p.detailAddress}
                    </p>
                    {!compact && <p className="mt-1 text-xs text-slate-400">등록자: {p.createdByName || "기존 등록자 미확인"}</p>}
                  </div>
                </div>
              </td>
              <td>{categories[p.category]}{p.coBrokerage && <span className="mt-1 block text-xs text-primary">공동중개</span>}</td>
              <td>
                <div className="text-xs text-slate-400">
                  {dealTypes[p.dealType] || p.dealType}
                </div>
                <div className="mt-1 font-semibold">{price(p)}</div>
              </td>
              <td>
                {Number(p.area).toLocaleString()}
                <span className="ml-1 text-xs text-slate-400">m²</span>
              </td>
              <td>
                <Badge value={p.status} />
              </td>
              {!compact && (
                <td className="text-slate-500">
                  {p.assignee?.name ||
                    data?.users.find((u) => u.id === p.assigneeId)?.name ||
                    "담당자"}
                </td>
              )}
              <td>
                <button type="button" aria-label={p.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                  aria-pressed={!!p.isFavorite} disabled={busy}
                  className="p-2 text-amber-500" onClick={(e) => { e.stopPropagation(); void run(() => toggleFavorite(p)); }}>
                  <Star size={18} fill={p.isFavorite ? "currentColor" : "none"} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && <Empty />}
    </div>
  );
  function exportCsv() {
    if (!data) return;
    const lines = [
      [
        "매물명",
        "주소",
        "유형",
        "거래",
        "매매가(원)",
        "보증금(원)",
        "임대료(월세는 월·연세는 연, 원)",
        "면적(m²)",
        "상태",
        "방 개수",
        "화장실 개수",
        "화장실 남녀 구분",
        "위반건축물 여부",
      ],
      ...filteredProperties.map((p) => [
        p.title,
        p.address,
        categories[p.category],
        p.dealType,
        p.price,
        p.deposit,
        p.monthlyRent,
        p.area,
        statuses[p.status],
        p.roomCount ?? "미등록",
        p.bathroomCount ?? "미등록",
        bathroomTypes[p.bathroomType || ""] || "미확인",
        p.isIllegalBuilding == null ? "미확인" : p.isIllegalBuilding ? "위반건축물" : "해당 없음",
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        [
          "\uFEFF" +
            lines
              .map((row) =>
                row
                  .map(
                    (v) =>
                      '"' +
                      String(v)
                        .replace(/^[=+@-]/, "'")
                        .replaceAll('"', '""') +
                      '"',
                  )
                  .join(","),
              )
              .join("\r\n"),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "룸키퍼_매물목록.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("현재 조회 목록을 다운로드했습니다.");
  }
  if (!data)
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 text-primary">
        <Loader2 className="animate-spin" />
        룸키퍼를 준비하고 있습니다.
      </div>
    );
  const revenueValues =
    demo && year !== new Date().getFullYear()
      ? (Array(12).fill(0) as number[])
      : data.revenues;
  const monthAmount = data.revenues[new Date().getMonth()] || 0;
  const chartData = revenueValues.map((amount, i) => ({
    month: `${i + 1}월`,
    amount: amount / 10000,
    cumulative:
      revenueValues.slice(0, i + 1).reduce((s, n) => s + n, 0) / 10000,
  }));
  return (
    <div className="min-h-screen">
      <Sidebar
        active={section}
        officeName={data.user.office?.name || "우리 사무실"}
        userName={data.user.name}
        mobile={mobile}
        onClose={() => setMobile(false)}
        onHelp={() => open("guide")}
      />
      <div className="lg:pl-[244px]">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-9">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobile(true)}
              className="lg:hidden"
              aria-label="메뉴 열기"
            >
              <Menu size={22} />
            </button>
            <span className="hidden text-sm text-slate-400 sm:block">
              워크스페이스
            </span>
            <ChevronRight
              className="hidden text-slate-300 sm:block"
              size={14}
            />
            <span className="text-sm font-medium">{title}</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium",
                demo
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-primary",
              )}
              onClick={() =>
                demo ? open("login") : notify("실제 서버와 연결되어 있습니다.")
              }
            >
              {demo ? "데모 워크스페이스" : "서버 연결됨"}
            </button>
            <span className="hidden text-xs text-slate-400 xl:inline">
              {new Date().toLocaleDateString("ko-KR", {
                timeZone: "Asia/Seoul",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
            <div className="relative">
              <button
                aria-label="일정 알림"
                onClick={() => setNotice(!notice)}
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-50"
              >
                <Bell size={19} />
                {todaySchedules.length > 0 && (
                  <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </button>
              {notice && (
                <div className="absolute right-0 top-12 z-30 w-80 rounded-xl border bg-white p-5 shadow-xl">
                  <h3 className="font-bold">다가오는 일정</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    브라우저 내 알림 · 이메일/SMS 발송 제외
                  </p>
                  {data.schedules
                    .filter((s) => {
                      const diff = +new Date(s.startsAt) - Date.now();
                      return diff >= 0 && diff <= s.reminderMinutes * 60000;
                    })
                    .map((s) => (
                      <button
                        key={s.id}
                        className="mt-4 block text-left text-sm"
                        onClick={() => {
                          setSelectedSchedule(s);
                          setNotice(false);
                        }}
                      >
                        {shortTime(s.startsAt)} · {s.title}
                      </button>
                    ))}
                  <p className="mt-4 text-xs text-slate-500">
                    오늘 총 {todaySchedules.length}개의 일정이 있습니다.
                  </p>
                  <Link
                    className="mt-3 block text-sm text-primary"
                    href="/calendar"
                    onClick={() => setNotice(false)}
                  >
                    전체 일정 보기
                  </Link>
                </div>
              )}
            </div>
            <span className="h-6 border-l border-slate-200" />
            <button
              className="avatar h-8 w-8"
              aria-label="계정 관리"
              onClick={() =>
                demo
                  ? open("login")
                  : void run(async () => {
                      await api("auth/logout", "POST");
                      localStorage.setItem("roomkeeper-mode", "demo");
                      await saveDemo(initialDemo(), []);
                      setDemo(true);
                      setRepresentativeVerified(false);
                      notify("로그아웃했습니다.");
                    })
              }
            >
              {demo ? data.user.name[0] : <LogOut size={16} />}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[1680px] px-5 py-7 lg:px-9 lg:py-8">
          <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
            <div>
              {section === "" && (
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  YOUR DAILY WORKSPACE
                </div>
              )}
              <h1 className="text-[27px] font-bold tracking-[-1px] text-slate-900">
                {section === "" ? `좋은 하루예요, ${data.user.name}님` : title}
                <span className="ml-2 text-xl">
                  {section === "" ? "☀️" : ""}
                </span>
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                {descriptions[section]}
              </p>
            </div>
            <div className="flex gap-2">
              {section === "" && (
                <Button variant="outline" asChild>
                  <Link href="/calendar">
                    <CalendarDays size={16} />
                    일정 보기
                  </Link>
                </Button>
              )}
              {canWrite &&
                [
                  "",
                  "properties",
                  "customers",
                  "calendar",
                  "contracts",
                  "office",
                ].includes(section) && (
                  <Button
                    disabled={section === "office" && !representativeVerified}
                    onClick={() =>
                      open(
                        section === "customers"
                          ? "customer"
                          : section === "calendar"
                            ? "schedule"
                            : section === "contracts"
                              ? "contract"
                              : section === "office"
                                ? "member"
                                : "property",
                      )
                    }
                  >
                    <Plus size={17} />
                    {section === "customers"
                      ? "고객 등록"
                      : section === "calendar"
                        ? "일정 등록"
                        : section === "contracts"
                          ? "계약 등록"
                          : section === "office"
                            ? "직원 추가"
                            : "매물 등록"}
                  </Button>
                )}
            </div>
          </div>
          {demo && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-100 bg-emerald-50/60 px-4 py-2.5 text-xs text-emerald-800">
              <span>
                샘플 데이터로 둘러보는 중입니다. 변경 사항은 이 브라우저에
                저장됩니다.
              </span>
              <button
                className="font-semibold underline underline-offset-2"
                onClick={() => open("login")}
              >
                내 사무실 연결하기
              </button>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
              <button onClick={() => setError("")} aria-label="오류 닫기">
                <X size={16} />
              </button>
            </div>
          )}
          {loading && (
            <div className="mb-4 flex items-center gap-2 text-xs text-primary">
              <Loader2 size={14} className="animate-spin" />
              데이터 동기화 중
            </div>
          )}
          {section === "" && (
            <>
              <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "전체 매물",
                    value: demo ? data.properties.length : total,
                    unit: "건",
                    icon: Building2,
                    color: "bg-emerald-50 text-primary",
                    sub: `공실 ${!demo && summary ? summary.vacantProperties : data.properties.filter((p) => p.status === "VACANT").length}건`,
                    link: "properties",
                  },
                  {
                    label: "진행 중인 계약",
                    value: stageCount("PRELIMINARY") + stageCount("SIGNED"),
                    unit: "건",
                    icon: FileCheck2,
                    color: "bg-blue-50 text-blue-500",
                    sub: "가계약 · 본계약 진행",
                    link: "contracts",
                  },
                  {
                    label: "잔금 대기",
                    value: stageCount("INTERIM"),
                    unit: "건",
                    icon: Clock3,
                    color: "bg-amber-50 text-amber-600",
                    sub: `완료 계약 ${stageCount("COMPLETED")}건`,
                    link: "contracts",
                  },
                  {
                    label: "이번 달 중개 매출",
                    value: representativeVerified
                      ? money(monthAmount)
                      : "대표 인증 필요",
                    unit: "원",
                    icon: Wallet,
                    color: "bg-violet-50 text-violet-500",
                    sub: "잔금 완료 시점 기준",
                    link: "revenue",
                  },
                ].map(
                  ({ label, value, unit, icon: Icon, color, sub, link }) => (
                    <Link
                      key={label}
                      href={"/" + link}
                      className="card p-5 transition hover:border-slate-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-500">
                          {label}
                        </span>
                        <span
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-lg",
                            color,
                          )}
                        >
                          <Icon size={19} strokeWidth={1.7} />
                        </span>
                      </div>
                      <div className="mt-3 text-[30px] font-bold tracking-tight text-slate-900">
                        {value}
                        <span className="ml-1.5 text-sm font-normal text-slate-400">
                          {label.includes("매출") ? "" : unit}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                        <span className="text-primary">
                          {label === "전체 매물"
                            ? "매물 현황"
                            : label.includes("매출")
                              ? "매출 현황"
                              : "계약 현황"}
                        </span>
                        <span className="mx-1 text-slate-200">|</span>
                        {sub}
                      </div>
                    </Link>
                  ),
                )}
              </div>
              <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
                {["BUILDING", "RETAIL", "LAND", "HOUSE"].map((type) => (
                  <Link
                    key={type}
                    href="/properties"
                    onClick={() => {
                      setCategory(type);
                      setPage(1);
                    }}
                    className="card group relative isolate overflow-hidden p-5"
                  >
                    <Building2 className="absolute right-4 top-5 h-16 w-16 text-slate-100" />
                    <div className="absolute inset-0 -z-10 bg-gradient-to-r from-white via-white/90 to-white/10" />
                    <div className="text-sm font-semibold text-slate-700">{categories[type]}</div>
                    <div className="mt-6 text-3xl font-bold text-slate-900">
                      {data.properties.filter((p) => p.category === type).length}
                      <span className="ml-1 text-sm font-medium">건</span>
                    </div>
                    <div className="mt-2 text-xs text-slate-500">{!demo ? "불러온 매물 기준 · " : ""}등록 매물</div>
                  </Link>
                ))}
              </div>
              <div className="mb-6 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                <section className="card">
                  <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                    <div className="flex items-center gap-2">
                      <h2 className="section-title">오늘의 업무</h2>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-500">
                        {data.tasks.filter((t) => !t.done).length}
                      </span>
                    </div>
                    <button
                      onClick={() => open("task")}
                      className="flex items-center gap-1 text-xs text-slate-400 hover:text-primary"
                    >
                      <Plus size={14} />
                      업무 추가
                    </button>
                  </div>
                  <div className="px-6 py-2">
                    {data.tasks.map((t) => (
                      <label
                        className="flex cursor-pointer items-center gap-3 border-b border-slate-100 py-[17px] last:border-0"
                        key={t.id}
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded"
                          checked={t.done}
                          disabled={busy}
                          onChange={() =>
                            void run(() =>
                              mutate(
                                `tasks/${t.id}`,
                                "PATCH",
                                { done: !t.done },
                                (d) => ({
                                  ...d,
                                  tasks: d.tasks.map((task) =>
                                    task.id === t.id
                                      ? { ...task, done: !task.done }
                                      : task,
                                  ),
                                }),
                                "업무 상태를 변경했습니다.",
                              ),
                            )
                          }
                        />
                        <span
                          className={cn(
                            "flex-1 text-sm",
                            t.done
                              ? "text-slate-400 line-through"
                              : "text-slate-600",
                          )}
                        >
                          {t.title}
                        </span>
                        <span
                          className={cn(
                            "badge hidden sm:inline-flex",
                            t.done
                              ? "text-slate-400 bg-slate-50"
                              : "bg-emerald-50 text-primary",
                          )}
                        >
                          {t.done ? "완료" : "진행 예정"}
                        </span>
                        <span className="ml-2 text-xs text-slate-400">
                          {shortTime(t.dueAt)}
                        </span>
                      </label>
                    ))}
                    {!data.tasks.length && (
                      <Empty text="오늘의 업무를 추가해 보세요." />
                    )}
                  </div>
                  <div className="flex items-center gap-2 border-t border-slate-100 px-6 py-3 text-xs text-slate-400">
                    <CircleCheck size={14} className="text-primary" />
                    {data.tasks.filter((t) => t.done).length}개의 업무를
                    완료했어요.
                  </div>
                </section>
                <section className="card">
                  <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                    <h2 className="section-title">오늘의 일정</h2>
                    <Link
                      href="/calendar"
                      className="flex items-center gap-1 text-xs text-slate-400"
                    >
                      전체 보기
                      <ChevronRight size={13} />
                    </Link>
                  </div>
                  <div className="p-6">
                    <div className="mb-5 flex items-center gap-2 text-xs text-slate-400">
                      <CalendarDays size={14} />
                      {dayLabel(new Date().toISOString())}
                    </div>
                    {todaySchedules.map((s, i) => (
                      <button
                        key={s.id}
                        onClick={() => setSelectedSchedule(s)}
                        className="mb-5 flex w-full items-start gap-4 text-left last:mb-1"
                      >
                        <div className="w-11 pt-1 text-xs font-medium text-slate-500">
                          {shortTime(s.startsAt)}
                        </div>
                        <div
                          className={cn(
                            "flex-1 border-l-2 pl-4",
                            i % 2 ? "border-blue-400" : "border-emerald-500",
                          )}
                        >
                          <span
                            className={cn(
                              "text-[11px] font-semibold",
                              i % 2 ? "text-blue-500" : "text-primary",
                            )}
                          >
                            {scheduleTypes[s.type] || "기존 만기"} · {s.assignee?.name || data.users.find((u) => u.id === s.assigneeId)?.name || "미확인"}
                          </span>
                          <div className="mt-1 text-sm font-medium text-slate-700">
                            {s.title}
                          </div>
                          <div className="mt-1 text-xs text-slate-400">
                            {shortTime(s.startsAt)} – {shortTime(s.endsAt)}
                          </div>
                        </div>
                      </button>
                    ))}
                    {!todaySchedules.length && (
                      <Empty text="오늘 예정된 일정이 없습니다." />
                    )}
                  </div>
                </section>
              </div>
              <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
                <section className="card overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-5">
                    <div className="flex items-center gap-2">
                      <h2 className="section-title">최근 등록 매물</h2>
                      <span className="text-xs text-slate-400">최근 5건</span>
                    </div>
                    <Link
                      href="/properties"
                      className="flex items-center gap-1 text-xs text-slate-400"
                    >
                      전체 보기
                      <ChevronRight size={13} />
                    </Link>
                  </div>
                  {propertyTable(
                    [
                      ...(!demo && summary
                        ? summary.recentProperties
                        : data.properties),
                    ]
                      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                      .slice(0, 5),
                    true,
                  )}
                </section>
                {representativeVerified ? (
                  <section className="card overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-5">
                      <h2 className="section-title">매출 추이</h2>
                      <span className="text-xs text-slate-400">
                        {year}년 · 만원
                      </span>
                    </div>
                    <div className="px-6">
                      <p className="text-xs text-slate-400">
                        연간 누적 중개 매출
                      </p>
                      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                        {money(revenueValues.reduce((s, n) => s + n, 0))}
                        <span className="ml-1 text-sm font-normal text-slate-400">
                          원
                        </span>
                      </div>
                    </div>
                    <div className="mt-5 h-[225px] pr-5">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={chartData}
                          margin={{ left: -10, right: 10, top: 10, bottom: 10 }}
                        >
                          <defs>
                            <linearGradient
                              id="revenueFill"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="#16705b"
                                stopOpacity={0.15}
                              />
                              <stop
                                offset="100%"
                                stopColor="#16705b"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            vertical={false}
                            stroke="#eef1f4"
                            strokeDasharray="3 3"
                          />
                          <XAxis
                            dataKey="month"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: "#94a3b8" }}
                            interval={2}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: "#94a3b8" }}
                          />
                          <Tooltip
                            formatter={(v: number) => [
                              `${v.toLocaleString()}만원`,
                              "월 매출",
                            ]}
                            contentStyle={{
                              borderRadius: 10,
                              borderColor: "#eee",
                              fontSize: 12,
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="amount"
                            stroke="#16705b"
                            strokeWidth={2}
                            fill="url(#revenueFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    <Link
                      href="/revenue"
                      className="flex items-center justify-center gap-1 border-t border-slate-100 py-3 text-xs text-slate-500"
                    >
                      매출 리포트 확인
                      <ChevronRight size={13} />
                    </Link>
                  </section>
                ) : (
                  <section className="card p-6">
                    <h2 className="section-title">대표 전용 매출 현황</h2>
                    <p className="my-5 text-sm text-slate-500">
                      추가 인증 후 매출을 확인할 수 있습니다.
                    </p>
                    <Button variant="outline" asChild>
                      <Link href="/revenue">매출 관리</Link>
                    </Button>
                  </section>
                )}
              </div>
            </>
          )}
          {section === "properties" && (
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 p-5">
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search
                      className="absolute left-3 top-3 text-slate-400"
                      size={16}
                    />
                    <input
                      aria-label="매물명 또는 주소 검색"
                      className="input w-64 pl-9"
                      placeholder="매물명 또는 주소 검색"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                    />
                  </div>
                  <select
                    className="input w-28"
                    aria-label="매물 유형"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">전체 유형</option>
                    {Object.entries(categories).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                  <select
                    className="input w-28"
                    aria-label="거래 유형"
                    value={dealFilter}
                    onChange={(e) => {
                      setDealFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">전체 거래</option>
                    {Object.entries(dealTypes).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    className="input w-28"
                    aria-label="매물 상태"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">전체 상태</option>
                    {Object.entries(statuses).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={exportCsv}>
                    <Download size={15} />
                    내보내기
                  </Button>
                  <button
                    aria-label="목록 보기"
                    className={cn(
                      "rounded-md p-2",
                      !grid ? "bg-slate-100" : "text-slate-400",
                    )}
                    onClick={() => setGrid(false)}
                  >
                    <List size={19} />
                  </button>
                  <button
                    aria-label="카드 보기"
                    className={cn(
                      "rounded-md p-2",
                      grid ? "bg-slate-100" : "text-slate-400",
                    )}
                    onClick={() => setGrid(true)}
                  >
                    <LayoutGrid size={18} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 px-5 pb-4">
                <Button variant={favoriteOnly ? "default" : "outline"} onClick={() => { setFavoriteOnly(!favoriteOnly); setPage(1); }}>
                  <Star size={15} /> 즐겨찾기
                </Button>
                <Button variant={coBrokerageOnly ? "default" : "outline"} onClick={() => { setCoBrokerageOnly(!coBrokerageOnly); setPage(1); }}>공동중개</Button>
              </div>
              <div className="px-5 pb-4 text-xs text-slate-400">
                {demo ? filteredProperties.length : total}개 매물{" "}
              </div>
              {!filteredProperties.length && (
                <Empty text="검색 조건에 맞는 매물이 없습니다." />
              )}
              {(() => {
                const groups = filteredProperties.reduce(
                  (acc, p) => {
                    const region = parentRegion(p.region);
                    if (!acc[region]) acc[region] = [];
                    acc[region].push(p);
                    return acc;
                  },
                  {} as Record<string, Property[]>,
                );
                return Object.entries(groups)
                  .sort(([a], [b]) => a.localeCompare(b, "ko"))
                  .map(([region, props]) => (
                    <div key={region} className="mb-6">
                      <h3 className="px-5 py-2 text-sm font-bold bg-slate-50 text-slate-700 border-y border-slate-100 mb-2">
                        {region}
                      </h3>
                      {grid ? (
                        <div className="grid gap-4 px-5 md:grid-cols-2 xl:grid-cols-3">
                          {props.map((p) => (
                            <button
                              key={p.id}
                              onClick={() => setSelectedProperty(p)}
                              className="overflow-hidden rounded-xl border border-slate-200 text-left hover:border-primary"
                            >
                              <div className="relative">
                                <PropertyPhoto
                                  category={p.category}
                                  photos={p.photos}
                                  className="aspect-[16/10] w-full"
                                  sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
                                />
                                <div className="absolute right-3 top-3"><Badge value={p.status} /></div>
                              </div>
                              <div className="p-5">
                                <div className="font-bold">{p.title}</div>
                                {p.coBrokerage && <span className="mt-2 badge bg-emerald-50 text-primary">공동중개</span>}
                                <p className="mt-2 text-xs text-slate-400">담당: {p.assignee?.name || "미확인"} · 등록: {p.createdByName || "미확인"}</p>
                                <div className="mt-2 text-xs text-slate-400">
                                  {p.address}
                                </div>
                                <div className="mt-5 text-lg font-bold text-primary">
                                  {price(p)}
                                </div>
                                <div className="mt-2 text-xs text-slate-500">
                                  {categories[p.category]} · {p.area} m² ·{" "}
                                  {p.floor}층
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        propertyTable(props)
                      )}
                    </div>
                  ));
              })()}
              {!demo && (
                <div className="flex items-center justify-end gap-3 border-t p-4 text-sm">
                  <Button
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    이전
                  </Button>
                  {page} / {Math.max(1, Math.ceil(total / 50))}
                  <Button
                    variant="outline"
                    disabled={page * 50 >= total}
                    onClick={() => setPage(page + 1)}
                  >
                    다음
                  </Button>
                </div>
              )}
            </section>
          )}
          {section === "map" && (
            <PropertyMap
              properties={data.properties}
              demo={demo}
              onSelect={setSelectedProperty}
            />
          )}
          {section === "customers" && (
            <section className="card">
              <div className="flex items-center justify-between p-5">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-3 text-slate-400"
                    size={16}
                  />
                  <input
                    className="input w-64 pl-9"
                    aria-label="고객 검색"
                    placeholder="고객명 또는 연락처 검색"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <span className="text-xs text-slate-400">최대 200명 표시</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th>고객명</th>
                      <th>유형</th>
                      <th>연락처</th>
                      <th>선호 지역</th>
                      <th>선호 조건</th>
                      <th>담당자</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.customers
                      .filter((c) => (c.name + c.phone).includes(search))
                      .map((c) => (
                        <tr
                          key={c.id}
                          className="cursor-pointer hover:bg-slate-50"
                          onClick={() => void openCustomer(c)}
                        >
                          <td>
                            <button
                              className="flex items-center gap-3 font-semibold"
                              onClick={() => void openCustomer(c)}
                            >
                              <span className="avatar h-8 w-8">
                                {c.name[0]}
                              </span>
                              {c.name}
                            </button>
                          </td>
                          <td>
                            <span className="badge bg-slate-100 text-slate-600">
                              {customerTypes[c.type]}
                            </span>
                          </td>
                          <td>{c.phone}</td>
                          <td>{c.regions.join(", ") || "조건 없음"}</td>
                          <td>
                            {c.categories
                              .map((c) => categories[c])
                              .join(", ") || "전체 유형"}
                            <div className="mt-1 text-xs text-slate-400">
                              {c.dealType === "SALE"
                                ? `매매 ${money(c.budgetMax)} 이하`
                                : c.dealType
                                  ? `${dealTypes[c.dealType]} · 보증금 ${money(c.depositMax)}${c.dealType === "JEONSE" ? "" : ` · ${c.dealType === "YEARLY" ? "연" : "월"} ${money(c.rentMax)}`}`
                                  : "거래 유형 미지정"}
                            </div>
                          </td>
                          <td>
                            {c.assignee?.name ||
                              data.users.find((u) => u.id === c.assigneeId)
                                ?.name}
                          </td>
                          <td>
                            <ChevronRight
                              size={16}
                              className="text-slate-300"
                            />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {!data.customers.length && (
                <Empty text="첫 고객을 등록해 보세요." />
              )}
            </section>
          )}
          {section === "matching" && (
            <>
              <section className="card mb-6 flex flex-wrap items-center gap-5 p-6">
                <span className="rounded-xl bg-emerald-50 p-3 text-primary">
                  <Sparkles size={24} />
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold">
                    조건을 분석하고, 가능성을 연결해요
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    지역 · 유형 · 예산 · 면적을 비교해 공실 매물을 추천합니다.
                  </p>
                </div>
                <select
                  className="input max-w-xs"
                  aria-label="매칭할 고객"
                  value={matchCustomer}
                  onChange={(e) => void match(e.target.value)}
                >
                  <option value="">고객을 선택해 주세요</option>
                  {data.customers
                    .filter((c) => ["TENANT", "BUYER"].includes(c.type))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · {customerTypes[c.type]}
                      </option>
                    ))}
                </select>
              </section>
              {matching ? (
                <Empty text="매물 조건을 분석하고 있습니다." />
              ) : !matchCustomer ? (
                <div className="card">
                  <Empty text="고객을 선택하면 추천 매물이 표시됩니다." />
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {matches.map((m) => (
                    <button
                      key={m.property.id}
                      onClick={() => setSelectedProperty(m.property)}
                      className="card p-6 text-left hover:border-emerald-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="badge bg-slate-100 text-slate-500">
                          {categories[m.property.category]}
                        </span>
                        <span className="text-lg font-bold text-primary">
                          {m.score}%{" "}
                          <span className="text-xs font-normal">매칭</span>
                        </span>
                      </div>
                      <h3 className="mt-5 font-bold">{m.property.title}</h3>
                      <p className="mt-2 text-xs text-slate-400">
                        {m.property.address}
                      </p>
                      <p className="mt-5 text-lg font-semibold">
                        {price(m.property)}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {m.reasons?.map((r) => (
                          <span
                            key={r.label}
                            className={cn(
                              "badge",
                              r.pass
                                ? "bg-emerald-50 text-primary"
                                : "bg-red-50 text-red-500",
                            )}
                          >
                            {r.pass ? "✓" : "×"} {r.label}
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                  {!matches.length && (
                    <Empty text="조건에 해당하는 공실 매물이 없습니다." />
                  )}
                </div>
              )}
            </>
          )}
          {section === "calendar" && (
            <div className="card p-5 lg:p-7">
              <div className="mb-5 flex flex-wrap gap-4 text-xs text-slate-500">
                <span>날짜를 눌러 일정 등록</span>
                <span className="text-primary">● 미팅</span>
                <span className="text-indigo-500">● 계약</span>
                <span className="text-amber-600">● 잔금</span>
                <span className="text-slate-500">● 일반 일정</span>
                <span className="text-rose-500">● 휴무</span>
              </div>
              <Calendar
                events={data.schedules}
                onSelect={(id) =>
                  setSelectedSchedule(
                    data.schedules.find((s) => s.id === id) || null,
                  )
                }
                onDate={(date) => {
                  if (!canWrite) return;
                  setScheduleDate(date);
                  open("schedule");
                }}
              />
            </div>
          )}
          {section === "contracts" && (
            <>
              <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
                {Object.entries(stages).map(([v, l], i) => (
                  <div className="card p-5" key={v}>
                    <div className="flex items-center justify-between text-sm text-slate-500">
                      {l}
                      <span className="text-xs text-slate-300">
                        STEP {i + 1}
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold">
                      {stageCount(v)}
                      <span className="ml-2 text-sm font-normal text-slate-400">
                        건
                      </span>
                    </p>
                  </div>
                ))}
              </div>
              <section className="card overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th>계약 매물</th>
                      <th>계약 고객</th>
                      <th>담당자</th>
                      <th>계약 금액</th>
                      <th>중개보수</th>
                      <th>진행 단계</th>
                      <th>잔금 예정일</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.contracts.map((c) => (
                      <tr
                        key={c.id}
                        className="cursor-pointer hover:bg-slate-50"
                        onClick={() => setSelectedContract(c)}
                      >
                        <td>
                          <button
                            className="font-semibold"
                            onClick={() => setSelectedContract(c)}
                          >
                            {c.property.title}
                          </button>
                          <p className="mt-1 text-xs text-slate-400">
                            {c.property.address}
                          </p>
                        </td>
                        <td>{c.customer.name}</td>
                        <td>{c.assignee?.name || data.users.find((u) => u.id === c.assigneeId)?.name || "미확인"}</td>
                        <td>{money(c.amount)}</td>
                        <td>{money(c.commission)}</td>
                        <td>
                          <Badge value={c.stage} />
                        </td>
                        <td>
                          {c.balanceAt
                            ? new Date(c.balanceAt).toLocaleDateString(
                                "ko-KR",
                                { timeZone: "Asia/Seoul" },
                              )
                            : "미정"}
                        </td>
                        <td>
                          <ChevronRight size={16} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!data.contracts.length && (
                  <Empty text="등록된 계약이 없습니다." />
                )}
              </section>
            </>
          )}
          {section === "personal" && <PersonalWorkspace userId={data.user.id} userName={data.user.name} contracts={data.contracts} schedules={data.schedules} demo={demo} canEdit={canWrite} />}
          {section === "activity" && <ActivityFeed refreshToken={activityRevision} demo={demo} activities={activities} />}
          {section === "tools" && (
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="card p-7">
                <div className="mb-6 flex items-center gap-3">
                  <span className="rounded-lg bg-emerald-50 p-2.5 text-primary">
                    <TrendingUp size={22} />
                  </span>
                  <div>
                    <h2 className="section-title">임대 수익률 계산기</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      연간 임대 수입 / 실투자금 기준
                    </p>
                  </div>
                </div>
                <div className="space-y-5">
                  {[
                    {
                      label: "매매가 (원)",
                      value: salePrice,
                      set: setSalePrice,
                    },
                    { label: "보증금 (원)", value: deposit, set: setDeposit },
                    { label: "월 임대료 (원)", value: rent, set: setRent },
                  ].map(({ label, value, set }) => (
                    <label key={label} className="field">
                      {label}
                      <input
                        className="input"
                        type="number"
                        min="0"
                        value={value}
                        onChange={(e) => set(Number(e.target.value))}
                      />
                      <span className="text-xs text-slate-400">
                        {money(value)}원
                      </span>
                    </label>
                  ))}
                </div>
                <div className="mt-7 rounded-xl bg-emerald-50 p-6">
                  <p className="text-sm text-primary">예상 연 수익률</p>
                  <p className="mt-2 text-4xl font-bold text-primary">
                    {salePrice > deposit
                      ? (((rent * 12) / (salePrice - deposit)) * 100).toFixed(2)
                      : "—"}
                    <span className="ml-1 text-lg">%</span>
                  </p>
                  <p className="mt-3 text-xs text-emerald-700/70">
                    세금, 대출 이자, 관리비, 공실 비용을 제외한 단순
                    수익률입니다.
                  </p>
                </div>
              </section>
              <section className="card p-7">
                <div className="mb-6 flex items-center gap-3">
                  <span className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                    <Wallet size={22} />
                  </span>
                  <div>
                    <h2 className="section-title">중개보수 계산기</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      거래 금액과 협의 요율을 직접 입력하세요.
                    </p>
                  </div>
                </div>
                <div className="space-y-5">
                  <label className="field">
                    거래 기준금액 (원)
                    <input
                      className="input"
                      type="number"
                      min="0"
                      value={commissionBase}
                      onChange={(e) =>
                        setCommissionBase(Number(e.target.value))
                      }
                    />
                    <span className="text-xs text-slate-400">
                      {money(commissionBase)}원
                    </span>
                  </label>
                  <label className="field">
                    적용 요율 (%)
                    <input
                      className="input"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={rate}
                      onChange={(e) =>
                        setRate(
                          Math.min(100, Math.max(0, Number(e.target.value))),
                        )
                      }
                    />
                  </label>
                </div>
                <div className="mt-7 rounded-xl bg-blue-50 p-6">
                  <p className="text-sm text-blue-700">
                    예상 중개보수 · 부가세 별도
                  </p>
                  <p className="mt-2 text-3xl font-bold text-blue-800">
                    {Math.round((commissionBase * rate) / 100).toLocaleString()}
                    <span className="ml-2 text-lg font-normal">원</span>
                  </p>
                  <p className="mt-3 text-xs leading-5 text-blue-700/70">
                    법정 상한요율을 자동 적용하지 않습니다. 거래 유형과 지역에
                    따른 적용 요율 및 한도액을 확인해 입력하세요.
                  </p>
                </div>
              </section>
            </div>
          )}
          {section === "revenue" && representativeVerified && (
            <>
              <div className="mb-6 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  잔금 완료된 계약의 중개보수를 기준으로 집계합니다.
                </p>
                <select
                  className="input w-28"
                  aria-label="매출 연도"
                  value={year}
                  onChange={(e) => {
                    if (
                      demo &&
                      Number(e.target.value) !== new Date().getFullYear()
                    )
                      notify("데모 매출은 현재 연도에만 제공됩니다.");
                    setYear(Number(e.target.value));
                  }}
                >
                  {Array.from(
                    { length: 5 },
                    (_, i) => new Date().getFullYear() - i,
                  ).map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div className="mb-6 grid gap-4 md:grid-cols-3">
                {[
                  [
                    "연간 누적 매출",
                    money(revenueValues.reduce((s, n) => s + n, 0)),
                  ],
                  [
                    "월평균 매출",
                    money(revenueValues.reduce((s, n) => s + n, 0) / 12),
                  ],
                  ["완료 계약", `${stageCount("COMPLETED")}건`],
                ].map(([l, v]) => (
                  <div className="card p-6" key={l}>
                    <p className="text-sm text-slate-500">{l}</p>
                    <p className="mt-3 text-3xl font-bold">{v}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-6 xl:grid-cols-2">
                <RevenueChart data={chartData} title="월별 중개보수 매출" />
                <RevenueChart
                  data={chartData}
                  title="누적 매출 추이"
                  cumulative
                />
              </div>
            </>
          )}
          {section === "office" && representativeVerified && (
            <section className="card overflow-x-auto">
              <div className="border-b border-slate-100 p-6">
                <h2 className="section-title">
                  {data.user.office?.name || "우리 사무실"}
                </h2>
                <p className="mt-2 text-xs text-slate-400">
                  마스터: 전체 관리 · 일반 중개사: 업무 등록 및 수정 · 인턴:
                  조회 및 개인 할 일
                </p>
              </div>
              <table className="w-full">
                <thead>
                  <tr>
                    <th>이름</th>
                    <th>이메일</th>
                    <th>권한</th>
                    <th>담당 매물</th>
                    <th>담당 고객</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="flex items-center gap-3 font-semibold">
                          <span className="avatar">{u.name[0]}</span>
                          {u.name}
                          {u.id === data.user.id && (
                            <span className="text-xs text-primary">나</span>
                          )}
                        </span>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        {data.user.role === "MASTER" ? (
                          <select
                            className="input w-36"
                            aria-label={`${u.name} 권한`}
                            value={u.role}
                            disabled={busy}
                            onChange={(e) => {
                              const role = e.target.value;
                              void run(async () => {
                                if (
                                  demo &&
                                  u.role === "MASTER" &&
                                  role !== "MASTER" &&
                                  data.users.filter((x) => x.role === "MASTER")
                                    .length <= 1
                                )
                                  throw new Error(
                                    "최소 한 명의 마스터가 필요합니다.",
                                  );
                                await mutate(
                                  `office/users/${u.id}`,
                                  "PATCH",
                                  { role },
                                  (d) => ({
                                    ...d,
                                    users: d.users.map((x) =>
                                      x.id === u.id ? { ...x, role } : x,
                                    ),
                                    user:
                                      d.user.id === u.id
                                        ? { ...d.user, role }
                                        : d.user,
                                  }),
                                );
                              });
                            }}
                          >
                            {Object.entries(roles).map(([v, l]) => (
                              <option key={v} value={v}>
                                {l}
                              </option>
                            ))}
                          </select>
                        ) : (
                          roles[u.role]
                        )}
                      </td>
                      <td>
                        {u._count?.properties ??
                          data.properties.filter((p) => p.assigneeId === u.id)
                            .length}
                        건
                      </td>
                      <td>
                        {u._count?.customers ??
                          data.customers.filter((c) => c.assigneeId === u.id)
                            .length}
                        명
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {["office", "revenue"].includes(section) &&
            !representativeVerified && (
              <section className="card p-10 text-center">
                <h2 className="text-xl font-bold">
                  대표 전용 {section === "office" ? "직원 관리" : "매출 관리"}
                </h2>
                <p className="my-4 text-slate-500">
                  대표 계정의 추가 인증 후 이용할 수 있습니다.
                </p>
                {data.user.role === "MASTER" ? (
                  <Button onClick={() => open("representative")}>
                    대표 추가 인증{demo ? " 체험" : ""}
                  </Button>
                ) : (
                  <p className="text-sm text-slate-500">
                    현재 계정은 대표 권한이 없습니다.
                  </p>
                )}
              </section>
            )}
          {representativeVerified &&
            ["office", "revenue"].includes(section) && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() =>
                  void run(async () => {
                    if (!demo) await api("auth/representative", "DELETE");
                    setRepresentativeVerified(false);
                    if (!demo)
                      setData((d) =>
                        d ? { ...d, revenues: [] } : d,
                      );
                  })
                }
              >
                대표 화면 잠그기
              </Button>
            )}
          {!navigation.some((n) => n.id === section) && (
            <div className="card p-10">
              <Empty text="요청하신 페이지가 없습니다." />
              <Button asChild>
                <Link href="/">대시보드로 이동</Link>
              </Button>
            </div>
          )}
          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-[11px] text-slate-400">
            <span>
              © {new Date().getFullYear()} Roomkeeper. 모든 중개 업무가 연결되는
              곳.
            </span>
            <div className="flex gap-4">
              <button onClick={() => open("guide")}>이용 가이드</button>
              {demo && (
                <button
                  onClick={() => {
                    void run(async () => {
                      await saveDemo(initialDemo(), []);
                      notify("샘플 데이터를 초기화했습니다.");
                    });
                  }}
                >
                  데모 초기화
                </button>
              )}
              <span className="font-medium text-slate-500">
                Made for better brokerage.
              </span>
            </div>
          </footer>
        </main>
      </div>
      {error &&
        (selectedProperty ||
          selectedCustomer ||
          selectedContract ||
          selectedSchedule) && (
          <div
            role="alert"
            className="fixed left-1/2 top-6 z-[90] flex max-w-lg -translate-x-1/2 items-center gap-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-lg"
          >
            {error}
            <button onClick={() => setError("")} aria-label="오류 닫기">
              <X size={16} />
            </button>
          </div>
        )}
      {toast && (
        <div
          role="status"
          className="fixed bottom-7 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-900 px-6 py-4 text-sm text-white shadow-xl"
        >
          <CircleCheck size={17} className="text-emerald-300" />
          {toast}
        </div>
      )}
      <Dialog
        open={!!modal}
        onOpenChange={(v) => {
          if (!v) setModal(null);
        }}
      >
        <DialogContent
          title={
            (
              {
                property: editingProperty ? "매물 수정" : "새 매물 등록",
                representative: "대표 추가 인증",
                customer: "고객 등록",
                schedule: "일정 등록",
                contract: "계약 등록",
                member: "직원 추가",
                task: "오늘의 업무 추가",
                login: "내 사무실 로그인",
                register: "새 사무실 만들기",
                guide: "룸키퍼 이용 가이드",
              } as Record<string, string>
            )[modal || ""] || ""
          }
          description={
            modal === "login"
              ? "서버에 연결해 실제 사무실 데이터를 관리하세요."
              : modal === "property"
                ? "가격은 원, 면적은 m² 단위로 입력합니다."
                : "필요한 정보를 입력하고 저장해 주세요."
          }
        >
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
            >
              {error}
            </p>
          )}
          {modal === "guide" ? (
            <div className="space-y-5 text-sm leading-6 text-slate-600">
              <p>
                매물과 고객을 등록하고, 자동매칭에서 고객별 추천 공실을
                확인하세요. 매물의 담당자는 상세 화면에서 배정할 수 있습니다.
              </p>
              <p>
                계약은 가계약 → 본계약 → 중도금 → 잔금 완료 순서로 진행됩니다.
                잔금이 완료되면 매물이 완료 처리되고 중개보수가 매출에
                반영됩니다.
              </p>
              <p>
                일정 알림은 상단 알림 패널에서 확인합니다. PDF 업로드와 실제
                지도는 서버 연결 및 Kakao 키 설정 후 사용할 수 있습니다.
              </p>
              <p className="rounded-lg bg-emerald-50 p-4 text-primary">
                데모 데이터는 브라우저에 저장됩니다. 서버 모드에서는 로그인한
                사무실의 데이터만 조회합니다.
              </p>
              <Button onClick={() => setModal(null)}>시작하기</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              {modal === "property" && (
                <PropertyFields
                  initial={editingProperty}
                  properties={data.properties}
                  commonPasswordFor={async (key, address) =>
                    demo
                      ? data.properties.find(
                          (p) => (p.buildingKey || p.address) === key,
                        )?.commonPassword
                      : (
                          await api<{ commonPassword?: string }>(
                            `properties/building?key=${encodeURIComponent(key)}&address=${encodeURIComponent(address)}`,
                          )
                        ).commonPassword
                  }
                />
              )}
              {modal === "representative" && (
                <>
                  <p className="text-sm text-slate-600">
                    {demo
                      ? "데모에서는 실제 인증 없이 대표 전용 화면을 체험할 수 있습니다."
                      : "직원 관리와 매출 조회를 위해 현재 대표 계정의 비밀번호를 다시 입력해 주세요. 인증은 15분간 유지됩니다."}
                  </p>
                  {!demo && (
                    <Field
                      name="password"
                      label="대표 비밀번호"
                      type="password"
                      required
                    />
                  )}
                </>
              )}
              {modal === "customer" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Field name="name" label="고객명" required />
                    <Field
                      name="type"
                      label="고객 유형"
                      options={customerTypes}
                      required
                    />
                  </div>
                  <Field name="phone" label="연락처" type="tel" required />
                  <Field name="regions" label="선호 지역 (쉼표로 구분)" />
                  <div className="grid grid-cols-2 gap-4">
                    <Field
                      name="category"
                      label="선호 매물 유형"
                      options={categories}
                    />
                    <Field
                      name="dealType"
                      label="선호 거래 유형"
                      options={dealTypes}
                    />
                    <Field
                      name="budgetMax"
                      label="매매 예산 상한 (원)"
                      type="number"
                      min="0"
                    />
                    <Field
                      name="depositMax"
                      label="보증금 상한 (원)"
                      type="number"
                      min="0"
                    />
                    <Field
                      name="rentMax"
                      label="임대료 상한 (월세는 월·연세는 연, 원)"
                      type="number"
                      min="0"
                    />
                    <Field
                      name="areaMin"
                      label="최소 면적 (m²)"
                      type="number"
                      step="0.01"
                      min="0"
                    />
                  </div>
                </>
              )}
              {modal === "schedule" && (
                <>
                  <Field name="title" label="일정명" defaultValue={editingSchedule?.title} required />
                  <Field name="assigneeId" label="일정 담당자" required disabled={data.user.role !== "MASTER"} defaultValue={editingSchedule?.assigneeId || data.user.id}
                    options={Object.fromEntries(data.users.map((u) => [u.id, u.name]))} />
                  <Field
                    name="type"
                    label="일정 유형"
                    options={scheduleTypes}
                    defaultValue={editingSchedule?.type === "EXPIRY" ? "GENERAL" : editingSchedule?.type}
                    required
                  />
                  <Field
                    name="startsAt"
                    label="시작 시간 (한국 시간)"
                    type="datetime-local"
                    defaultValue={
                      editingSchedule ? new Date(new Date(editingSchedule.startsAt).getTime() + 9 * 3600000).toISOString().slice(0,16) : scheduleDate ? `${scheduleDate}T10:00` : undefined
                    }
                    required
                  />
                  <Field
                    name="endsAt"
                    label="종료 시간 (한국 시간)"
                    type="datetime-local"
                    defaultValue={
                      editingSchedule ? new Date(new Date(editingSchedule.endsAt).getTime() + 9 * 3600000).toISOString().slice(0,16) : scheduleDate ? `${scheduleDate}T11:00` : undefined
                    }
                    required
                  />
                  <Field
                    name="reminderMinutes"
                    label="알림 (시작 몇 분 전)"
                    type="number"
                    min="0"
                    defaultValue={editingSchedule?.reminderMinutes ?? 30}
                  />
                  <p className="text-xs text-slate-400">
                    설정된 시간에 상단 알림 패널에서 확인할 수 있습니다. 휴무는 시작일부터 종료일까지 달력에 표시합니다.
                  </p>
                </>
              )}
              {modal === "contract" && (
                <>
                  <label className="field">
                    계약 매물 (계약 전 매물만 표시)
                    <select
                      name="propertyId"
                      className="input"
                      required
                      value={contractPropertyId}
                      onChange={(e) => setContractPropertyId(e.target.value)}
                    >
                      <option value="" disabled>
                        매물 선택
                      </option>
                      {data.properties
                        .filter((p) => p.status === "VACANT")
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                    </select>
                  </label>
                  <Field name="assigneeId" label="계약 담당자" required defaultValue={data.user.id}
                    options={Object.fromEntries(data.users.filter((u) => data.user.role === "MASTER" || u.id === data.user.id).map((u) => [u.id, u.name]))} />
                  <Field
                    name="customerId"
                    label="계약 고객"
                    options={Object.fromEntries(
                      data.customers.map((c) => [c.id, c.name]),
                    )}
                    required
                  />
                  <Field
                    name="amount"
                    label="계약 금액 (원)"
                    type="number"
                    min="0"
                    required
                  />
                  <Field
                    name="commission"
                    label="중개보수 (원)"
                    type="number"
                    min="0"
                    required
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="coBrokerage"
                      value="true"
                      className="rounded"
                    />
                    공동중개 여부
                  </label>
                  {data.properties.find((p) => p.id === contractPropertyId)
                    ?.dealType === "JEONSE" && (
                    <Field
                      key={contractPropertyId}
                      name="insuranceLimit"
                      label="보증보험 한도금액 (원)"
                      type="number"
                      min="0"
                      defaultValue={String(
                        data.properties.find((p) => p.id === contractPropertyId)
                          ?.insuranceLimit || "",
                      )}
                    />
                  )}
                  <Field name="balanceAt" label="잔금 예정일" type="date" />
                </>
              )}
              {(modal === "member" || modal === "register") && (
                <>
                  <Field name="name" label="이름" required />
                  {modal === "register" && (
                    <Field name="officeName" label="사무실 이름" required />
                  )}
                </>
              )}
              {(modal === "login" ||
                modal === "register" ||
                modal === "member") && (
                <>
                  <Field name="email" label="이메일" type="email" required />
                  <label className="field">
                    비밀번호{modal !== "login" && " (12자 이상)"}
                    <input
                      className="input"
                      name="password"
                      type="password"
                      autoComplete={
                        modal === "login" ? "current-password" : "new-password"
                      }
                      minLength={modal === "login" ? 1 : 12}
                      maxLength={100}
                      required
                    />
                  </label>
                </>
              )}
              {modal === "member" && (
                <Field
                  name="role"
                  label="권한"
                  options={roles}
                  defaultValue="AGENT"
                  required
                />
              )}
              {modal === "task" && (
                <Field name="title" label="할 일" required />
              )}
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModal(null)}
                >
                  취소
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}{" "}
                  {modal === "login"
                    ? "로그인"
                    : modal === "register"
                      ? "사무실 만들기"
                      : "저장"}
                </Button>
              </div>
              {modal === "login" && (
                <p className="text-center text-sm text-slate-500">
                  새로 시작하시나요?{" "}
                  <button
                    type="button"
                    className="font-semibold text-primary"
                    onClick={() => open("register")}
                  >
                    사무실 만들기
                  </button>
                </p>
              )}
            </form>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selectedProperty}
        onOpenChange={(v) => {
          if (!v) setSelectedProperty(null);
        }}
      >
        <DialogContent title={selectedProperty?.title || "매물 상세"}>
          {selectedProperty && (
            <>
              <PropertyGallery key={selectedProperty.id} category={selectedProperty.category} photos={selectedProperty.photos} />
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  {categories[selectedProperty.category]} ·{" "}
                  {dealTypes[selectedProperty.dealType] ||
                    selectedProperty.dealType}
                </span>
                <Badge value={selectedProperty.status} />
              </div>
              <p className="mt-5 text-3xl font-bold text-primary">
                {price(selectedProperty)}
              </p>
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <MapPin size={16} />
                {selectedProperty.address} {selectedProperty.detailAddress}
              </p>
              <div className="flex items-center justify-between mt-6 mb-2">
                <h3 className="font-bold text-sm">면적 정보</h3>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setShowPyeong(!showPyeong)}
                >
                  {showPyeong ? "제곱미터(m²)로 보기" : "평수로 보기"}
                </Button>
              </div>
              <div className="mb-5 grid grid-cols-4 rounded-lg bg-slate-50 p-4 text-center">
                <div>
                  <p className="subtle">전용 면적</p>
                  <p className="mt-2 font-semibold">
                    {showPyeong
                      ? (Number(selectedProperty.area) * 0.3025).toFixed(1) +
                        " 평"
                      : selectedProperty.area + " m²"}
                  </p>
                </div>
                <div>
                  <p className="subtle">계약 면적</p>
                  <p className="mt-2 font-semibold">
                    {selectedProperty.contractArea
                      ? showPyeong
                        ? (
                            Number(selectedProperty.contractArea) * 0.3025
                          ).toFixed(1) + " 평"
                        : selectedProperty.contractArea + " m²"
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="subtle">층수 정보</p>
                  <p className="mt-2 font-semibold">
                    {selectedProperty.floor ?? "—"} /{" "}
                    {selectedProperty.totalFloors ?? "—"} 층
                  </p>
                </div>
              </div>
              <dl className="my-5 grid grid-cols-2 gap-4 rounded-lg border p-4 text-sm">
                {[
                  ["등록자", selectedProperty.createdByName || "기존 매물 · 등록자 기록 없음"],
                  ["담당자", selectedProperty.assignee?.name || data.users.find((u) => u.id === selectedProperty.assigneeId)?.name || "미확인"],
                  ["사용승인일", selectedProperty.approvalDate || "미등록"],
                  ["건축물 용도", selectedProperty.buildingUse || "미등록"],
                  ["주차 대수", selectedProperty.parkingSpaces == null ? "미등록" : `${selectedProperty.parkingSpaces}대`],
                  ["방 개수", selectedProperty.roomCount == null ? "미등록" : `${selectedProperty.roomCount}개`],
                  ["화장실 개수", selectedProperty.bathroomCount == null ? "미등록" : `${selectedProperty.bathroomCount}개`],
                  ["화장실 남녀 구분", bathroomTypes[selectedProperty.bathroomType || ""] || "미확인"],
                  ["위반건축물 여부", selectedProperty.isIllegalBuilding == null ? "미확인" : selectedProperty.isIllegalBuilding ? "위반건축물" : "해당 없음"],
                  ...(selectedProperty.category === "RETAIL" ? [["권리금", money(selectedProperty.premium)]] : []),
                  ["공동중개", selectedProperty.coBrokerage ? "공동중개 매물" : "일반 매물"],
                  ["월 관리비", money(selectedProperty.managementFee)],
                  [
                    "방향",
                    directions[selectedProperty.direction || ""] || "미확인",
                  ],
                  [
                    "임대인",
                    `${selectedProperty.landlordName || "—"} ${selectedProperty.landlordPhone || ""}`,
                  ],
                  [
                    "임차인",
                    `${selectedProperty.tenantName || "—"} ${selectedProperty.tenantPhone || ""}`,
                  ],
                  ["만기 날짜", selectedProperty.expiryDate || "—"],
                  [
                    "공동현관 비밀번호",
                    selectedProperty.commonPassword || "미등록",
                  ],
                  ["세대 비밀번호", selectedProperty.unitPassword || "미등록"],
                  [
                    "보증보험 한도",
                    selectedProperty.insuranceLimit == null
                      ? "미등록"
                      : money(selectedProperty.insuranceLimit),
                  ],
                  [
                    "광고 매체",
                    selectedProperty.advertisingChannels
                      ?.map((c) => advertisingChannels[c])
                      .join(", ") || "없음",
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="mt-1 whitespace-pre-wrap font-medium">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mb-5 flex flex-wrap gap-2">
                <Button variant="outline" disabled={busy} onClick={() => void run(() => toggleFavorite(selectedProperty))}>
                  <Star size={16} fill={selectedProperty.isFavorite ? "currentColor" : "none"} />
                  {selectedProperty.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const popup = window.open("", "_blank");
                    if (!popup) {
                      notify("브리핑 자료를 열려면 팝업을 허용해 주세요.");
                      return;
                    }
                    const escape = (value: unknown) =>
                      String(value ?? "").replace(
                        /[&<>"']/g,
                        (c) =>
                          ({
                            "&": "&amp;",
                            "<": "&lt;",
                            ">": "&gt;",
                            '"': "&quot;",
                            "'": "&#39;",
                          })[c]!,
                      );
                    const p = selectedProperty;
                    popup.document.write(
                      `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escape(p.title)} · 매물 브리핑</title><style>body{font-family:sans-serif;max-width:800px;margin:60px auto;padding:24px;color:#163c40}h1{border-bottom:3px solid #0d9488;padding-bottom:24px}td{padding:12px;border-bottom:1px solid #ddd}table{width:100%}p{white-space:pre-wrap}@media print{button{display:none}}</style></head><body><h1>${escape(p.title)}</h1><p>${escape(data.user.office?.name)}</p><table>${[
                        ["소재지", p.address + " " + (p.detailAddress || "")],
                        ["매물 유형", categories[p.category]],
                        ["거래 유형", dealTypes[p.dealType]],
                        ["가격", price(p)],
                        [
                          "전용면적",
                          p.area +
                            " m² (" +
                            (Number(p.area) * 0.3025).toFixed(1) +
                            "평)",
                        ],
                        [
                          "계약면적",
                          p.contractArea
                            ? p.contractArea +
                              " m² (" +
                              (Number(p.contractArea) * 0.3025).toFixed(1) +
                              "평)"
                            : "미등록",
                        ],
                        ["방향", directions[p.direction || ""] || "미확인"],
                        ["월 관리비", money(p.managementFee)],
                        ["방 개수", p.roomCount == null ? "미등록" : `${p.roomCount}개`],
                        ["화장실 개수", p.bathroomCount == null ? "미등록" : `${p.bathroomCount}개`],
                        ["화장실 남녀 구분", bathroomTypes[p.bathroomType || ""] || "미확인"],
                        ["위반건축물 여부", p.isIllegalBuilding == null ? "미확인" : p.isIllegalBuilding ? "위반건축물" : "해당 없음"],
                      ]
                        .map(
                          ([label, value]) =>
                            `<tr><td>${escape(label)}</td><td>${escape(value)}</td></tr>`,
                        )
                        .join(
                          "",
                        )}</table><p>${escape(p.description)}</p><button onclick="window.print()">인쇄 · PDF 저장</button></body></html>`,
                    );
                    popup.document.close();
                  }}
                >
                  <FileText size={15} />
                  브리핑 자료 · PDF
                </Button>
                {canWrite && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditingProperty(selectedProperty);
                      setSelectedProperty(null);
                      setError("");
                      setModal("property");
                    }}
                  >
                    매물 수정
                  </Button>
                )}
              </div>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-500">
                {selectedProperty.description || "등록된 설명이 없습니다."}
              </p>
              <ActivityFeed refreshToken={activityRevision} demo={demo} activities={activities} entityType="property" entityId={selectedProperty.id} />
              {canWrite && (
                <label className="field mt-6">
                  매물 상태
                  <select
                    className="input"
                    value={selectedProperty.status}
                    disabled={busy}
                    onChange={(e) => {
                      const status = e.target.value;
                      void run(async () => {
                        if (
                          demo &&
                          data.contracts.some(
                            (c) =>
                              c.propertyId === selectedProperty.id &&
                              c.stage !== "COMPLETED",
                          )
                        )
                          throw new Error(
                            "계약 진행 중인 매물은 계약 단계에서 변경하세요.",
                          );
                        await mutate(
                          `properties/${selectedProperty.id}/status`,
                          "PATCH",
                          { status },
                          (d) => ({
                            ...d,
                            properties: d.properties.map((p) =>
                              p.id === selectedProperty.id
                                ? { ...p, status }
                                : p,
                            ),
                          }),
                        );
                        setSelectedProperty({ ...selectedProperty, status });
                      });
                    }}
                  >
                    {Object.entries(statuses).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {data.user.role === "MASTER" && representativeVerified && (
                <Assignment
                  users={data.users}
                  value={selectedProperty.assigneeId}
                  disabled={busy}
                  onChange={(assigneeId) =>
                    void run(async () => {
                      await mutate(
                        `properties/${selectedProperty.id}/assignee`,
                        "PATCH",
                        { assigneeId },
                        (d) => ({
                          ...d,
                          properties: d.properties.map((p) =>
                            p.id === selectedProperty.id
                              ? {
                                  ...p,
                                  assigneeId,
                                  assignee: {
                                    name: d.users.find(
                                      (u) => u.id === assigneeId,
                                    )!.name,
                                  },
                                }
                              : p,
                          ),
                        }),
                      );
                      setSelectedProperty({ ...selectedProperty, assigneeId, assignee: { name: data.users.find((u) => u.id === assigneeId)?.name || "미확인" } });
                    })
                  }
                />
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selectedCustomer}
        onOpenChange={(v) => {
          if (!v) setSelectedCustomer(null);
        }}
      >
        <DialogContent
          title={
            selectedCustomer
              ? `${selectedCustomer.name} · ${customerTypes[selectedCustomer.type]}`
              : "고객 상세"
          }
        >
          {selectedCustomer && (
            <>
              <p className="text-sm text-slate-500">{selectedCustomer.phone}</p>
              <p className="mt-3 text-sm">
                선호 지역: {selectedCustomer.regions.join(", ") || "미지정"}
              </p>
              {data.user.role === "MASTER" && representativeVerified && (
                <Assignment
                  users={data.users}
                  value={selectedCustomer.assigneeId}
                  disabled={busy}
                  onChange={(assigneeId) =>
                    void run(async () => {
                      await mutate(
                        `customers/${selectedCustomer.id}/assignee`,
                        "PATCH",
                        { assigneeId },
                        (d) => ({
                          ...d,
                          customers: d.customers.map((c) =>
                            c.id === selectedCustomer.id
                              ? {
                                  ...c,
                                  assigneeId,
                                  assignee: {
                                    name: d.users.find(
                                      (u) => u.id === assigneeId,
                                    )!.name,
                                  },
                                }
                              : c,
                          ),
                        }),
                      );
                      setSelectedCustomer({ ...selectedCustomer, assigneeId, assignee: { name: data.users.find((u) => u.id === assigneeId)?.name || "미확인" } });
                    })
                  }
                />
              )}
              <ActivityFeed refreshToken={activityRevision} demo={demo} activities={activities} entityType="customer" entityId={selectedCustomer.id} />
              <h3 className="mt-6 font-semibold">상담 이력</h3>
              <div className="mt-4 max-h-60 space-y-3 overflow-y-auto">
                {selectedCustomer.notes.map((n) => (
                  <div key={n.id} className="rounded-lg bg-slate-50 p-4">
                    <p className="whitespace-pre-wrap text-sm">{n.content}</p>
                    <p className="mt-2 text-xs text-slate-400">
                      {n.authorName} ·{" "}
                      {new Date(n.createdAt).toLocaleDateString("ko-KR")}
                    </p>
                  </div>
                ))}
                {!selectedCustomer.notes.length && (
                  <p className="text-sm text-slate-400">
                    아직 상담 이력이 없습니다.
                  </p>
                )}
              </div>
              {canWrite && (
                <form
                  className="mt-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const content = String(new FormData(form).get("content"));
                    void run(async () => {
                      const note = {
                        id: uid(),
                        content,
                        authorName: data.user.name,
                        createdAt: new Date().toISOString(),
                      };
                      await mutate(
                        `customers/${selectedCustomer.id}/notes`,
                        "POST",
                        { content },
                        (d) => ({
                          ...d,
                          customers: d.customers.map((c) =>
                            c.id === selectedCustomer.id
                              ? { ...c, notes: [note, ...c.notes] }
                              : c,
                          ),
                        }),
                      );
                      setSelectedCustomer({
                        ...selectedCustomer,
                        notes: [note, ...selectedCustomer.notes],
                      });
                      form.reset();
                    });
                  }}
                >
                  <textarea
                    name="content"
                    required
                    maxLength={10000}
                    className="input h-24 py-3"
                    placeholder="상담 내용을 기록하세요."
                    aria-label="상담 내용"
                  />
                  <Button type="submit" className="mt-3" disabled={busy}>
                    <Plus size={15} />
                    상담 기록 추가
                  </Button>
                </form>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selectedContract}
        onOpenChange={(v) => {
          if (!v) setSelectedContract(null);
        }}
      >
        <DialogContent title="계약 진행 관리">
          {selectedContract && (
            <>
              <h3 className="font-bold">{selectedContract.property.title}</h3>
              <p className="mt-2 text-sm text-slate-500">
                고객 {selectedContract.customer.name} · 중개보수{" "}
                {money(selectedContract.commission)}원
              </p>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={!!selectedContract.coBrokerage}
                  disabled={!canWrite || busy}
                  onChange={(e) => {
                    const coBrokerage = e.target.checked;
                    void run(async () => {
                      await mutate(
                        `contracts/${selectedContract.id}`,
                        "PATCH",
                        { coBrokerage },
                        (d) => ({
                          ...d,
                          contracts: d.contracts.map((c) =>
                            c.id === selectedContract.id
                              ? { ...c, coBrokerage }
                              : c,
                          ),
                        }),
                      );
                      setSelectedContract({ ...selectedContract, coBrokerage });
                    });
                  }}
                />
                공동중개로 받은 매물 · 공동 진행 계약
              </label>
              {selectedContract.property.dealType === "JEONSE" && (
                <p className="mt-3 text-sm">
                  보증보험 한도:{" "}
                  {selectedContract.insuranceLimit == null
                    ? "미등록"
                    : money(selectedContract.insuranceLimit)}
                </p>
              )}
              <div className="my-6 grid grid-cols-4 gap-1">
                {Object.entries(stages).map(([s, l], i) => (
                  <div
                    key={s}
                    className={cn(
                      "border-t-[3px] pt-3 text-center text-xs",
                      i <= Object.keys(stages).indexOf(selectedContract.stage)
                        ? "border-primary font-semibold text-primary"
                        : "border-slate-100 text-slate-400",
                    )}
                  >
                    {l}
                  </div>
                ))}
              </div>
              {canWrite && selectedContract.stage !== "COMPLETED" && (
                <Button
                  className="w-full"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const stage =
                        Object.keys(stages)[
                          Object.keys(stages).indexOf(selectedContract.stage) +
                            1
                        ];
                      const history = {
                        id: uid(),
                        fromStage: selectedContract.stage,
                        toStage: stage,
                        actorName: data.user.name,
                        createdAt: new Date().toISOString(),
                      };
                      await mutate(
                        `contracts/${selectedContract.id}/stage`,
                        "PATCH",
                        { stage },
                        (d) => ({
                          ...d,
                          contracts: d.contracts.map((c) =>
                            c.id === selectedContract.id
                              ? {
                                  ...c,
                                  stage,
                                  histories: [history, ...c.histories],
                                }
                              : c,
                          ),
                          properties: d.properties.map((p) =>
                            p.id === selectedContract.propertyId &&
                            stage === "COMPLETED"
                              ? { ...p, status: "COMPLETED" }
                              : p,
                          ),
                          revenues: d.revenues.map((r, i) =>
                            i === new Date().getMonth() && stage === "COMPLETED"
                              ? r + Number(selectedContract.commission)
                              : r,
                          ),
                        }),
                      );
                      setSelectedContract({
                        ...selectedContract,
                        stage,
                        histories: [history, ...selectedContract.histories],
                      });
                    })
                  }
                >
                  {
                    stages[
                      Object.keys(stages)[
                        Object.keys(stages).indexOf(selectedContract.stage) + 1
                      ]
                    ]
                  }{" "}
                  처리
                </Button>
              )}
              <div className="mt-6 border-t pt-5">
                <h3 className="text-sm font-semibold">계약서 PDF</h3>
                {selectedContract.documents.map((doc) => (
                  <a
                    className="mt-3 flex items-center gap-2 text-sm text-primary"
                    key={doc.id}
                    href={`/api/documents/${doc.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileText size={16} />
                    {doc.originalName}
                  </a>
                ))}
                {canWrite && (
                  <label className="mt-3 block text-sm text-slate-500">
                    <span className="mb-2 block text-xs">
                      10MB 이하 PDF · 서버 연결 시 업로드 가능
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      disabled={busy || demo}
                      className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const input = e.currentTarget;
                        void run(async () => {
                          if (file.size > 10 * 1024 * 1024)
                            throw new Error("10MB 이하 파일을 선택하세요.");
                          const body = new FormData();
                          body.append("file", file);
                          const doc = await api<Contract["documents"][number]>(
                            `contracts/${selectedContract.id}/documents`,
                            "POST",
                            body,
                          );
                          setSelectedContract({
                            ...selectedContract,
                            documents: [...selectedContract.documents, doc],
                          });
                          notify("계약서를 업로드했습니다.");
                          input.value = "";
                        });
                      }}
                    />
                  </label>
                )}
              </div>
              <ActivityFeed refreshToken={activityRevision} demo={demo} activities={activities} entityType="contract" entityId={selectedContract.id} />
              <h3 className="mt-6 text-sm font-semibold">단계 변경 이력</h3>
              <div className="mt-3 space-y-3">
                {selectedContract.histories.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between text-xs text-slate-500"
                  >
                    <span>
                      {h.actorName} · {stages[h.toStage]}
                    </span>
                    <span>
                      {new Date(h.createdAt).toLocaleString("ko-KR", {
                        timeZone: "Asia/Seoul",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!selectedSchedule}
        onOpenChange={(v) => {
          if (!v) setSelectedSchedule(null);
        }}
      >
        <DialogContent title={selectedSchedule?.title || "일정 상세"}>
          {selectedSchedule && (
            <>
              <span className="badge bg-emerald-50 text-primary">
                {scheduleTypes[selectedSchedule.type] || "기존 만기"}
              </span>
              <p className="mt-4 text-sm">담당자: {selectedSchedule.assignee?.name || data.users.find((u) => u.id === selectedSchedule.assigneeId)?.name || "미확인"}</p>
              <p className="mt-5 text-sm">
                {dayLabel(selectedSchedule.startsAt)}
              </p>
              <p className="mt-2 text-lg font-semibold">
                {shortTime(selectedSchedule.startsAt)} –{" "}
                {shortTime(selectedSchedule.endsAt)}
              </p>
              <p className="mt-4 text-sm text-slate-500">
                시작 {selectedSchedule.reminderMinutes}분 전 알림
              </p>
              <ActivityFeed refreshToken={activityRevision} demo={demo} activities={activities} entityType="schedule" entityId={selectedSchedule.id} />
              {canWrite && <Button className="mt-4 mr-2" variant="outline" onClick={() => {
                setEditingSchedule(selectedSchedule); setSelectedSchedule(null); setModal("schedule");
              }}>일정 수정</Button>}
              {canWrite && (
                <Button
                  className="mt-6"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await mutate(
                        `schedules/${selectedSchedule.id}`,
                        "DELETE",
                        undefined,
                        (d) => ({
                          ...d,
                          schedules: d.schedules.filter(
                            (s) => s.id !== selectedSchedule.id,
                          ),
                        }),
                        "일정을 삭제했습니다.",
                      );
                      setSelectedSchedule(null);
                    })
                  }
                >
                  <Trash2 size={15} />
                  일정 삭제
                </Button>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
function Assignment({
  users,
  value,
  onChange,
  disabled,
}: {
  users: DemoState["users"];
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <label className="field mt-5">
      담당 직원 배정
      <select
        className="input"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {users.map((u) => (
          <option value={u.id} key={u.id}>
            {u.name} · {roles[u.role]}
          </option>
        ))}
      </select>
    </label>
  );
}
function RevenueChart({
  data,
  title,
  cumulative = false,
}: {
  data: { month: string; amount: number; cumulative: number }[];
  title: string;
  cumulative?: boolean;
}) {
  return (
    <section className="card p-6">
      <h2 className="section-title">{title}</h2>
      <p className="mt-2 text-xs text-slate-400">단위: 만원</p>
      <div className="mt-5 h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          {cumulative ? (
            <AreaChart data={data}>
              <CartesianGrid vertical={false} stroke="#eef1f4" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(v: number) => [
                  `${v.toLocaleString()}만원`,
                  "누적 매출",
                ]}
              />
              <Area
                dataKey="cumulative"
                stroke="#16705b"
                fill="#e6f2ed"
                strokeWidth={2}
              />
            </AreaChart>
          ) : (
            <BarChart data={data}>
              <CartesianGrid vertical={false} stroke="#eef1f4" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(v: number) => [
                  `${v.toLocaleString()}만원`,
                  "월 매출",
                ]}
              />
              <Bar
                dataKey="amount"
                fill="#16705b"
                radius={[5, 5, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
