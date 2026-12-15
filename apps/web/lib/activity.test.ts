import assert from "node:assert/strict";
import { test } from "node:test";
import { demoChanges, matchesActivityType } from "./activity";
import { initialDemo } from "./demo";

test("each new consultation generates one customer NOTE with only the new text", () => {
  const before = initialDemo();
  const customer = before.customers[0];
  const existing = {
    id: "previous",
    authorName: "이전 담당자",
    content: "이전 상담",
    createdAt: "2026-12-14T12:00:00Z",
  };
  customer.notes = [existing];
  const note = {
    id: "new",
    authorName: before.user.name,
    content: "주차 문의\n다음 주 방문",
    createdAt: "2026-12-15T12:00:00Z",
  };
  const after = structuredClone(before);
  after.customers[0].notes.unshift(note);
  const logs = demoChanges(before, after, before.user.name);
  assert.deepEqual(logs, [{
    id: note.id,
    entityType: "customer",
    entityId: customer.id,
    entityTitle: customer.name,
    action: "NOTE",
    actorName: note.authorName,
    createdAt: note.createdAt,
    changes: [{ field: "content", before: null, after: note.content }],
  }]);
  assert.ok(matchesActivityType(logs[0], "consultation"));
  assert.ok(matchesActivityType(logs[0], "customer"));
  assert.ok(!matchesActivityType(logs[0], "property"));
  assert.deepEqual(demoChanges(after, structuredClone(after), before.user.name), []);
});

test("an unrelated customer change does not repeat saved consultations", () => {
  const before = initialDemo();
  before.customers[0].notes.push({
    id: "saved",
    authorName: before.user.name,
    content: "방문 예약",
    createdAt: "2026-12-15T12:00:00Z",
  });
  const after = structuredClone(before);
  after.customers[0].assigneeId = "demo-agent";
  const logs = demoChanges(before, after, before.user.name);
  assert.equal(logs.length, 1);
  assert.equal(logs[0].action, "UPDATE");
  assert.deepEqual(logs[0].changes.map((change) => change.field), ["assigneeId"]);
  assert.ok(!matchesActivityType(logs[0], "consultation"));
});
