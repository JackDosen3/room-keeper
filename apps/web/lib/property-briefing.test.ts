import assert from "node:assert/strict";
import { test } from "node:test";
import { initialDemo } from "./demo";
import { propertyBriefing } from "./property-briefing";

const property = {
  ...initialDemo().properties[0],
  category: "RETAIL",
  price: "1250000000",
  deposit: "10000000",
  monthlyRent: "450000",
  area: "132.00",
};

test("briefing labels the amounts for the selected deal only, without rounding won", () => {
  const brief = (dealType: string) => propertyBriefing({ ...property, dealType });
  assert.deepEqual(brief("SALE").prices, [{ label: "매매가", value: "12억 5,000만 원" }]);
  assert.deepEqual(brief("JEONSE").prices, [{ label: "전세 보증금", value: "1,000만 원" }]);
  assert.deepEqual(brief("MONTHLY").prices, [
    { label: "보증금", value: "1,000만 원" },
    { label: "월세", value: "45만 원" },
  ]);
  assert.equal(brief("YEARLY").prices[1].label, "연간 임대료");
  assert.equal(brief("SHORT_TERM").prices[1].label, "단기 월세");
  assert.equal(propertyBriefing({ ...property, monthlyRent: 421548 }).prices[1].value, "421,548원");
});

test("briefing keeps explicit zeros, area conversions, violation status and known details", () => {
  const sparse = propertyBriefing({ ...property, floor: null, totalFloors: null, managementFee: 0 });
  assert.deepEqual(sparse.area, { meters: "132 m²", pyeong: "약 39.93평" });
  assert.deepEqual(sparse.facts, [
    { label: "월 관리비", value: "0원" },
    { label: "위반건축물 여부", value: "미확인" },
  ]);
  const full = propertyBriefing({
    ...property, floor: -2, totalFloors: 8, contractArea: "160.00", roomCount: 0,
    bathroomCount: 2, bathroomType: "SEPARATE", isIllegalBuilding: false,
    parkingSpaces: 3, vatType: "SEPARATE", premium: 120000000,
  });
  const facts = Object.fromEntries(full.facts.map(({ label, value }) => [label, value]));
  assert.equal(facts["층수"], "지하 2층 / 총 8층");
  assert.equal(facts["계약면적"], "160 m² (약 48.4평)");
  assert.equal(facts["방 개수"], "0개");
  assert.equal(facts["화장실"], "2개 · 남녀구분");
  assert.equal(facts["위반건축물 여부"], "해당 없음");
  assert.equal(facts["주차"], "가능 · 3대");
  assert.equal(facts["부가세"], "별도");
  assert.equal(facts["권리금"], "1억 2,000만 원");
});

test("briefing leaves out private data and non-retail premiums", () => {
  const brief = propertyBriefing({
    ...property, category: "HOUSE", detailAddress: "101동 202호", premium: 10,
    landlordName: "private", landlordPhone: "private", landlordCarrier: "private",
    tenantName: "private", tenantPhone: "private", unitPassword: "private",
    commonPassword: "private", specialNotes: "private", coBrokerageNotes: "private",
    assignee: { name: "private" }, description: "첫 줄\n둘째 줄",
    photos: ["https://example.com/photo.jpg", "data:text/html,private"],
  }, "테스트 사무소");
  assert.doesNotMatch(JSON.stringify(brief), /private|권리금/);
  assert.equal(brief.officeName, "테스트 사무소");
  assert.equal(brief.address, property.address + " 101동 202호");
  assert.equal(brief.description, "첫 줄\n둘째 줄");
  assert.deepEqual(brief.photos, ["https://example.com/photo.jpg"]);
});
