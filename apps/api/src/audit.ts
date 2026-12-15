import type { Prisma } from "@prisma/client";
export type AuditChange = {field:string;before:Prisma.InputJsonValue|null;after:Prisma.InputJsonValue|null};
export function auditChanges(before:Record<string,unknown>|null,after:Record<string,unknown>|null): AuditChange[] {
  const excluded = new Set(["id", "officeId", "createdAt", "updatedAt", "passwordHash", "storageKey", "favorites", "notes", "histories", "documents", "property", "customer", "assignee"]);
  const normalize = (value:unknown):Prisma.InputJsonValue|null => value == null ? null : JSON.parse(JSON.stringify(value));
  return Object.keys(after || before || {}).filter(field=>!excluded.has(field)).flatMap((field): AuditChange[]=> {
    const oldValue=normalize(before?.[field]),newValue=normalize(after?.[field]);
    if(JSON.stringify(oldValue)===JSON.stringify(newValue)) return [];
    if(field.toLowerCase().includes("password")) return [{field,before:before?"비공개":null,after:after?"변경됨":null}];
    if(field==="photos") return [{field,before:Array.isArray(oldValue)?oldValue.length:0,after:Array.isArray(newValue)?newValue.length:0}];
    return [{field,before:oldValue,after:newValue}];
  });
}
