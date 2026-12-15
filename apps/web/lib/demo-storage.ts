import type { DemoState } from "./demo";
import type { Activity } from "@/components/activity-feed";

type DemoCache = { data: DemoState; activities: Activity[] };
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("roomkeeper-demo", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("workspace");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("데모 저장소를 열지 못했습니다."));
  });
}
export async function readDemo(): Promise<DemoCache | null> {
  const db = await database();
  try {
    return await new Promise<DemoCache | null>((resolve, reject) => {
      const request = db.transaction("workspace", "readonly").objectStore("workspace").get("current");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error("저장된 데모를 불러오지 못했습니다."));
    });
  } finally { db.close(); }
}
export async function writeDemo(data: DemoState, activities: Activity[]): Promise<void> {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction("workspace", "readwrite");
      transaction.objectStore("workspace").put({ data, activities }, "current");
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(new Error("데모를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요."));
      transaction.onerror = () => reject(new Error("데모를 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요."));
    });
  } finally { db.close(); }
}
