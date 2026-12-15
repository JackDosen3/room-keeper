import type { DemoState } from "./demo";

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

export const entities: Record<string, string> = { property: "매물", customer: "고객", contract: "계약", schedule: "일정", task: "업무", user: "직원", settlement: "정산", document: "서류", consultation: "상담" };

export function matchesActivityType(activity: Activity, filter: string) {
  return !filter || activity.entityType === filter ||
    (filter === "consultation" && activity.entityType === "customer" && activity.action === "NOTE");
}

function summarize(field: string, value: unknown, state: DemoState): unknown {
  if (field === "commonPassword" || field === "unitPassword") return value ? "설정됨" : "미등록";
  if (field === "photos") return `${Array.isArray(value) ? value.length : 0}장`;
  if (field === "assigneeId") return state.users.find((u) => u.id === value)?.name || value;
  return value ?? null;
}
export function demoChanges(before: DemoState, after: DemoState, actorName: string): Activity[] {
  const logs: Activity[] = [];
  // Match the server's customer NOTE event. Only record each new note once.
  if (before.customers !== after.customers) {
    const previous = new Map(before.customers.map((customer) => [customer.id, customer.notes]));
    for (const customer of after.customers) {
      const existing = previous.get(customer.id);
      if (!customer.notes.length || existing === customer.notes) continue;
      const savedIds = new Set(existing?.map((note) => note.id));
      for (const note of customer.notes) {
        if (savedIds.has(note.id)) continue;
        logs.push({
          id: note.id,
          entityType: "customer",
          entityId: customer.id,
          entityTitle: customer.name,
          action: "NOTE",
          actorName: note.authorName,
          changes: [{ field: "content", before: null, after: note.content }],
          createdAt: note.createdAt,
        });
      }
    }
  }
  const groups = [ ["properties", "property"], ["customers", "customer"], ["contracts", "contract"], ["schedules", "schedule"], ["tasks", "task"], ["users", "user"] ] as const;
  const ignored = new Set(["id", "officeId", "createdAt", "updatedAt", "assignee", "property", "customer", "histories", "documents", "notes", "latitude", "longitude", "isFavorite", "passwordHash", "password", "office", "_count"]);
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
