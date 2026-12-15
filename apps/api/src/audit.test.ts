import {test} from "node:test";
import assert from "node:assert/strict";
import {Prisma} from "@prisma/client";
import {auditChanges} from "./audit";
test("audit preserves changed money, cleared values, and original text",()=> {
  assert.deepEqual(auditChanges({price:new Prisma.Decimal(100),approvalDate:"2026-01-01",description:"기존"},{price:new Prisma.Decimal(200),approvalDate:null,description:"변경"}),[
    {field:"price",before:"100",after:"200"},
    {field:"approvalDate",before:"2026-01-01",after:null},
    {field:"description",before:"기존",after:"변경"}
  ]);
});
test("audit excludes passwords and photo payloads while recording the changes",()=> {
  const before={passwordHash:"old-hash",commonPassword:"1234",unitPassword:"5678",photos:["secret-before"],updatedAt:new Date(0)};
  const after={passwordHash:"new-hash",commonPassword:"1235",unitPassword:"5679",photos:["secret-after"],updatedAt:new Date(1)};
  const changes=auditChanges(before,after);
  assert.equal(changes.length,3);
  assert.ok(!JSON.stringify(changes).match(/1234|1235|5678|5679|hash|secret-/));
  assert.deepEqual(changes.find(c=>c.field==="photos"),{field:"photos",before:1,after:1});
  assert.deepEqual(auditChanges(after,after),[]);
});

test("property facility audit distinguishes zero, false, and cleared unknown values", () => {
  const changes = auditChanges(
    { roomCount: 1, bathroomCount: 2, bathroomType: "SHARED", isIllegalBuilding: true },
    { roomCount: 0, bathroomCount: null, bathroomType: "SEPARATE", isIllegalBuilding: false },
  );
  assert.deepEqual(changes, [
    { field: "roomCount", before: 1, after: 0 },
    { field: "bathroomCount", before: 2, after: null },
    { field: "bathroomType", before: "SHARED", after: "SEPARATE" },
    { field: "isIllegalBuilding", before: true, after: false },
  ]);
  assert.deepEqual(auditChanges({ isIllegalBuilding: false }, { isIllegalBuilding: null }), [
    { field: "isIllegalBuilding", before: false, after: null },
  ]);
});
