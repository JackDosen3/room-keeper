/** Run only against an isolated test API/database; creates two offices with test data. */
import assert from "node:assert/strict";
const base = process.env.TEST_API_URL || "http://127.0.0.1:4000/api";
const stamp = crypto.randomUUID();
function client() {
  const cookies = new Map();
  return async (path, method = "GET", body, expected = 200) => {
    const form = body instanceof FormData;
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(cookies.size
          ? { cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") }
          : {}),
        ...(body && !form ? { "content-type": "application/json" } : {}),
      },
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
    const result = await response.json();
    assert.equal(
      response.status,
      expected,
      `${method} ${path}: ${JSON.stringify(result)}`,
    );
    for (const cookie of response.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(";")[0].split("=");
      if (value.join("=")) cookies.set(name, value.join("="));
      else cookies.delete(name);
    }
    return result;
  };
}
const a = client(),
  b = client(),
  intern = client();
await a(
  "/auth/register",
  "POST",
  {
    officeName: "QA 사무실 A",
    name: "테스터 A",
    email: `a-${stamp}@example.com`,
    password: "qa-only-password-123456",
  },
  201,
);
await b(
  "/auth/register",
  "POST",
  {
    officeName: "QA 사무실 B",
    name: "테스터 B",
    email: `b-${stamp}@example.com`,
    password: "qa-only-password-123456",
  },
  201,
);
await a("/revenues", "GET", undefined, 403);
await a("/office", "GET", undefined, 403);
await a("/auth/representative", "POST", { password: "wrong" }, 401);
assert.equal((await a("/auth/representative")).verified, false);
await a(
  "/auth/representative",
  "POST",
  { password: "qa-only-password-123456" },
  201,
);
assert.equal((await a("/auth/representative")).verified, true);
const propertyBody = {
  title: "QA 역삼 오피스",
  category: "BUILDING",
  dealType: "MONTHLY",
  address: "서울 강남구 테헤란로 152",
  region: "강남구",
  latitude: 37.5007,
  longitude: 127.0365,
  area: 132,
  deposit: 100000000,
  monthlyRent: 4500000,
  buildingKey: "qa-building",
  contractArea: 160,
  managementFee: 100000,
  direction: "SOUTH",
  landlordName: "임대인",
  landlordPhone: "010-1111-2222",
  tenantName: "임차인",
  tenantPhone: "010-3333-4444",
  listedByTenant: true,
  expiryDate: "2027-03-01",
  commonPassword: "1234#",
  unitPassword: "5678#",
  advertisingChannels: ["NAVER", "ZIGBANG"],
};
const property = await a("/properties", "POST", propertyBody, 201);
assert.equal(property.commonPassword, "1234#");
assert.equal(property.managementFee, "100000");
assert.equal(property.expiryDate, "2027-03-01");
assert.deepEqual(property.advertisingChannels, ["NAVER", "ZIGBANG"]);
const unit = await a(
  "/properties",
  "POST",
  {
    ...propertyBody,
    title: "같은 건물 다른 호실",
    latitude: null,
    longitude: null,
    commonPassword: "9999#",
  },
  201,
);
assert.equal((await a(`/properties/${property.id}`)).commonPassword, "9999#");
await a(`/properties/${unit.id}`, "PATCH", {
  ...propertyBody,
  title: "수정한 호실",
  latitude: null,
  longitude: null,
  commonPassword: "8888#",
});
assert.equal((await a(`/properties/${property.id}`)).commonPassword, "8888#");
assert.equal(
  (await a("/properties/building?key=qa-building")).commonPassword,
  "8888#",
);
assert.equal(
  (await b("/properties/building?key=qa-building")).commonPassword,
  undefined,
);
await b(`/properties/${property.id}`, "PATCH", propertyBody, 404);
await a("/properties", "POST", { ...propertyBody, expiryDate: undefined }, 400);
await a("/properties", "POST", { ...propertyBody, contractArea: 1 }, 400);
const jeonse = await a(
  "/properties",
  "POST",
  {
    ...propertyBody,
    buildingKey: "qa-jeonse",
    title: "의정부 가능동 전세",
    address: "경기 의정부시 가능로 1",
    region: "경기 의정부시 가능동",
    dealType: "JEONSE",
    insuranceLimit: 200000000,
    latitude: null,
    longitude: null,
  },
  201,
);
await a(
  "/properties",
  "POST",
  {
    ...propertyBody,
    buildingKey: "qa-yearly",
    title: "의정부 민락동 연세",
    address: "경기 의정부시 민락로 1",
    region: "경기 의정부시 민락동",
    dealType: "YEARLY",
    monthlyRent: 12000000,
    latitude: null,
    longitude: null,
  },
  201,
);
assert.equal(
  (await a("/properties?q=" + encodeURIComponent("의정부시"))).total,
  2,
);
assert.equal((await a("/properties?dealType=YEARLY")).total, 1);
assert.equal(
  (await a("/properties?region=" + encodeURIComponent("경기 의정부시"))).total,
  2,
);
await a(
  "/properties",
  "POST",
  { ...propertyBody, officeId: crypto.randomUUID() },
  400,
);
const map = await a(
  "/properties/map?sw_lat=37.49&sw_lng=127.02&ne_lat=37.51&ne_lng=127.05",
);
assert.equal(map.total, 1);
await a(
  "/properties/map?sw_lat=38&sw_lng=127&ne_lat=37&ne_lng=128",
  "GET",
  undefined,
  400,
);
await a(
  "/properties/map?sw_lat=oops&sw_lng=127&ne_lat=37&ne_lng=128",
  "GET",
  undefined,
  400,
);
await b(`/properties/${property.id}`, "GET", undefined, 404);
const other = await b("/auth/me");
await a(
  `/properties/${property.id}/assignee`,
  "PATCH",
  { assigneeId: other.id },
  400,
);
const customer = await a(
  "/customers",
  "POST",
  {
    name: "QA 고객",
    phone: "010-0000-0000",
    type: "TENANT",
    regions: ["강남구"],
    categories: ["BUILDING"],
    dealType: "MONTHLY",
    depositMax: 120000000,
    rentMax: 5000000,
    areaMin: 100,
  },
  201,
);
await a(`/properties/${unit.id}/status`, "PATCH", { status: "COMPLETED" });
const matches = await a(`/matching/customer/${customer.id}`);
assert.equal(matches.items[0].score, 100);
await b(`/matching/customer/${customer.id}`, "GET", undefined, 404);
await a(
  `/customers/${customer.id}/notes`,
  "POST",
  { content: "QA 상담 기록" },
  201,
);
const contract = await a(
  "/contracts",
  "POST",
  {
    propertyId: property.id,
    customerId: customer.id,
    amount: 100000000,
    commission: 2500000,
    coBrokerage: true,
  },
  201,
);
assert.equal(contract.coBrokerage, true);
await a(`/contracts/${contract.id}`, "PATCH", { coBrokerage: false });
assert.equal((await a(`/contracts/${contract.id}`)).coBrokerage, false);
assert.equal((await a(`/properties/${property.id}`)).status, "NEGOTIATING");
await a(
  "/contracts",
  "POST",
  {
    propertyId: property.id,
    customerId: customer.id,
    amount: 1,
    commission: 1,
  },
  409,
);
assert.equal((await a(`/matching/customer/${customer.id}`)).total, 0);
await a(
  `/properties/${property.id}/status`,
  "PATCH",
  { status: "VACANT" },
  409,
);
await a(
  `/contracts/${contract.id}/stage`,
  "PATCH",
  { stage: "COMPLETED" },
  409,
);
for (const stage of ["SIGNED", "INTERIM", "COMPLETED"])
  await a(`/contracts/${contract.id}/stage`, "PATCH", { stage });
await a(
  `/contracts/${contract.id}/stage`,
  "PATCH",
  { stage: "COMPLETED" },
  409,
);
const revenues = await a("/revenues");
assert.equal(
  revenues.reduce((sum, r) => sum + Number(r.amount), 0),
  2500000,
);
assert.equal((await a(`/properties/${property.id}`)).status, "COMPLETED");
assert.equal((await a(`/contracts/${contract.id}`)).histories.length, 4);
const pdf = new FormData();
pdf.append(
  "file",
  new Blob(["%PDF-1.4\nQA fixture\n%%EOF"], { type: "application/pdf" }),
  "qa-contract.pdf",
);
const doc = await a(`/contracts/${contract.id}/documents`, "POST", pdf, 201);
await b(`/documents/${doc.id}`, "GET", undefined, 404);
await a(
  "/office/users",
  "POST",
  {
    name: "QA 인턴",
    email: `intern-${stamp}@example.com`,
    password: "qa-only-password-123456",
    role: "INTERN",
  },
  201,
);
await intern(
  "/auth/login",
  "POST",
  { email: `intern-${stamp}@example.com`, password: "qa-only-password-123456" },
  201,
);
await intern("/properties", "POST", propertyBody, 403);
await intern("/revenues", "GET", undefined, 403);
await intern("/office", "GET", undefined, 403);
await intern(
  "/auth/representative",
  "POST",
  { password: "qa-only-password-123456" },
  403,
);
await intern(
  "/office/users",
  "POST",
  {
    name: "bad",
    email: "bad@example.com",
    password: "qa-only-password-123456",
    role: "MASTER",
  },
  403,
);
const task = await intern(
  "/tasks",
  "POST",
  { title: "나의 할 일", dueAt: new Date().toISOString() },
  201,
);
await intern(`/tasks/${task.id}`, "PATCH", { done: true });
await a(`/tasks/${task.id}`, "PATCH", { done: false }, 404);
const me = await a("/auth/me");
await a(`/office/users/${me.id}`, "PATCH", { role: "AGENT" }, 409);
console.log(
  "PASS: authentication, tenant isolation, bounds validation, matching, contract lifecycle, revenue idempotency, PDF isolation, intern role, own tasks, last-master protection",
);

const jeonseContract = await a(
  "/contracts",
  "POST",
  {
    propertyId: jeonse.id,
    customerId: customer.id,
    amount: 200000000,
    commission: 500000,
    coBrokerage: true,
  },
  201,
);
assert.equal(jeonseContract.insuranceLimit, "200000000");
await a("/auth/representative", "DELETE");
await a("/revenues", "GET", undefined, 403);
await a("/office", "GET", undefined, 403);
console.log(
  "PASS: property fields, shared building passwords, cross-office isolation, city search, annual rent, joint brokerage, insurance inheritance, representative verification and lock",
);
