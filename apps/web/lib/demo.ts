import type {
  Property,
  Customer,
  Contract,
  Schedule,
  Task,
  User,
} from "./types";
const uid = () => crypto.randomUUID();
export function initialDemo() {
  const today = new Date();
  const at = (hour: number, day = 0) => {
    const d = new Date(today);
    d.setDate(d.getDate() + day);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const user: User = {
    id: "demo-user",
    name: "김지우",
    email: "jiwoo@example.com",
    role: "MASTER",
    officeId: "demo-office",
    office: { name: "룸키퍼 공인중개사사무소" },
  };
  const names = [
    "역삼 센트럴 오피스",
    "성수 어반스퀘어 1층 상가",
    "한남 리버뷰 빌라",
    "서초 프라임 빌딩",
    "성수 메이커스 스튜디오",
    "논현 코너 상가",
    "용인 물류 창고",
    "양평 전원주택 부지",
  ];
  const addresses = [
    "서울 강남구 테헤란로 152",
    "서울 성동구 연무장길 36",
    "서울 용산구 독서당로 70",
    "서울 서초구 서초대로 250",
    "서울 성동구 성수이로 66",
    "서울 강남구 논현로 650",
    "경기 용인시 처인구 백암면",
    "경기 양평군 서종면",
  ];
  const properties: Property[] = names.map((title, i) => ({
    id: `demo-p${i}`,
    title,
    category: [
      "BUILDING",
      "RETAIL",
      "HOUSE",
      "BUILDING",
      "FACTORY",
      "RETAIL",
      "WAREHOUSE",
      "LAND",
    ][i],
    dealType: i === 2 || i === 3 || i === 7 ? "SALE" : (i === 1 ? "JEONSE" : "MONTHLY"),
    status:
      i === 1 || i === 3 ? "NEGOTIATING" : i === 2 ? "COMPLETED" : "VACANT",
    address: addresses[i],
    region:
      i === 0 || i === 5
        ? "강남구"
        : i === 1 || i === 4
          ? "성동구"
          : i === 2
            ? "용산구"
            : i === 3
              ? "서초구"
              : i === 6
                ? "용인시"
                : "양평군",
    latitude: [
      37.5007, 37.5445, 37.5339, 37.4919, 37.5413, 37.5111, 37.163, 37.602,
    ][i],
    longitude: [
      127.0365, 127.0557, 127.006, 127.0077, 127.056, 127.0328, 127.371, 127.35,
    ][i],
    area: [132, 82.5, 165, 628, 198, 66, 1200, 990][i],
    floor: i === 3 ? 7 : 1,
    totalFloors: i === 3 ? 7 : 10,
    price: [0, 0, 1800000000, 4500000000, 0, 0, 0, 850000000][i],
    deposit: [100000000, 50000000, 0, 0, 70000000, 30000000, 200000000, 0][i],
    monthlyRent: [4500000, 3200000, 0, 0, 3800000, 2200000, 10000000, 0][i],
    createdByName: i % 2 ? "박서준" : user.name,
    coBrokerage: i === 1 || i === 5,
    photos: [],
    description:
      "채광이 좋고 접근성이 뛰어난 매물입니다. 자세한 조건은 담당 중개사에게 문의해 주세요.",
    assigneeId: i % 2 ? "demo-agent" : user.id,
    assignee: { name: i % 2 ? "박서준" : "김지우" },
    createdAt: at(10, -i),
  }));
  const customers: Customer[] = [
    {
      id: "demo-c0",
      name: "이수민",
      phone: "010-0000-1001",
      type: "TENANT",
      regions: ["강남구", "성동구"],
      categories: ["BUILDING", "RETAIL"],
      dealType: "MONTHLY",
      depositMax: 150000000,
      rentMax: 5000000,
      areaMin: 80,
      areaMax: 200,
    },
    {
      id: "demo-c1",
      name: "정현우",
      phone: "010-0000-1002",
      type: "BUYER",
      regions: ["서초구", "용산구"],
      categories: ["BUILDING", "HOUSE"],
      dealType: "SALE",
      budgetMax: 5000000000,
    },
    {
      id: "demo-c2",
      name: "최유진",
      phone: "010-0000-1003",
      type: "LANDLORD",
      regions: ["성동구"],
      categories: ["RETAIL"],
    },
    {
      id: "demo-c3",
      name: "강민재",
      phone: "010-0000-1004",
      type: "TENANT",
      regions: ["성동구"],
      categories: ["FACTORY", "RETAIL"],
      dealType: "MONTHLY",
      depositMax: 100000000,
      rentMax: 4000000,
    },
  ].map((c) => ({
    ...c,
    notes: [],
    assigneeId: user.id,
    assignee: { name: "김지우" },
  })) as Customer[];
  const contracts: Contract[] = [
    {
      id: "demo-k0",
      assigneeId: user.id,
      propertyId: properties[1].id,
      customerId: customers[0].id,
      property: properties[1],
      customer: customers[0],
      stage: "SIGNED",
      amount: 50000000,
      commission: 3000000,
      balanceAt: at(14, 3),
      documents: [],
      histories: [
        {
          id: "h0",
          toStage: "SIGNED",
          actorName: user.name,
          createdAt: at(10, -1),
        },
      ],
    },
    {
      id: "demo-k1",
      assigneeId: "demo-agent",
      propertyId: properties[3].id,
      customerId: customers[1].id,
      property: properties[3],
      customer: customers[1],
      stage: "INTERIM",
      amount: 4500000000,
      commission: 18000000,
      balanceAt: at(11, 7),
      documents: [],
      histories: [],
    },
    {
      id: "demo-k2",
      assigneeId: user.id,
      balanceAt: at(14, -2),
      propertyId: properties[2].id,
      customerId: customers[1].id,
      property: properties[2],
      customer: customers[1],
      stage: "COMPLETED",
      amount: 1800000000,
      commission: 7200000,
      documents: [],
      histories: [],
    },
  ];
  const schedules: Schedule[] = [
    {
      id: "demo-s0",
      assigneeId: user.id,
      assignee: { name: user.name },
      title: "이수민 고객 · 성수 상가 현장 미팅",
      type: "MEETING",
      startsAt: at(11),
      endsAt: at(12),
      reminderMinutes: 30,
    },
    {
      id: "demo-s1",
      assigneeId: "demo-agent",
      assignee: { name: "박서준" },
      title: "서초 프라임 빌딩 계약 서류 확인",
      type: "CONTRACT",
      startsAt: at(14),
      endsAt: at(15),
      reminderMinutes: 30,
    },
    {
      id: "demo-s2",
      assigneeId: user.id,
      assignee: { name: user.name },
      title: "성수 어반스퀘어 잔금",
      type: "BALANCE",
      startsAt: at(14, 3),
      endsAt: at(15, 3),
      reminderMinutes: 60,
    },
  ];
  const tasks: Task[] = [
    {
      id: "demo-t0",
      title: "역삼 센트럴 오피스 임대 조건 확인",
      done: false,
      dueAt: at(10),
    },
    {
      id: "demo-t1",
      title: "이수민 고객 추천 매물 전달",
      done: false,
      dueAt: at(11),
    },
    {
      id: "demo-t2",
      title: "서초 빌딩 계약 서류 준비",
      done: false,
      dueAt: at(14),
    },
    {
      id: "demo-t3",
      title: "신규 고객 상담 내용 정리",
      done: true,
      dueAt: at(9),
    },
  ];
  return {
    user,
    properties,
    customers,
    contracts,
    schedules,
    tasks,
    users: [
      user,
      {
        ...user,
        id: "demo-agent",
        name: "박서준",
        email: "seojun@example.com",
        role: "AGENT",
      },
      {
        ...user,
        id: "demo-intern",
        name: "한소희",
        email: "sohee@example.com",
        role: "INTERN",
      },
    ],
    revenues: [
      4200000, 6800000, 5100000, 9400000, 7500000, 11200000, 8600000, 13500000,
      10200000, 15800000, 7200000, 0,
    ],
  };
}
export type DemoState = ReturnType<typeof initialDemo>;
export { uid };
