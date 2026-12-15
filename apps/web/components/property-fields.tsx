"use client";
import { useRef, useState } from "react";
import { Button } from "./ui/button";
import { MoneyInput } from "./money-input";
import { Trash2 } from "lucide-react";
import {
  advertisingChannels,
  bathroomTypes,
  buildingUses,
  categories,
  dealTypes,
  directions,
  type Property,
} from "@/lib/types";

type AddressResult = {
  roadAddress: string;
  jibunAddress: string;
  address: string;
  sido: string;
  sigungu: string;
  bname: string;
  buildingCode: string;
};
type PostcodeConstructor = new (options: {
  oncomplete: (data: AddressResult) => void;
  width: string;
  height: number;
}) => { embed: (element: HTMLElement) => void };
declare global {
  interface Window {
    daum?: { Postcode: PostcodeConstructor };
  }
}
let postcodeLoading: Promise<void> | undefined;
function loadPostcode() {
  if (window.daum?.Postcode) return Promise.resolve();
  if (!postcodeLoading)
    postcodeLoading = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        postcodeLoading = undefined;
        reject(
          new Error(
            "주소 검색을 불러오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.",
          ),
        );
      };
      document.head.appendChild(script);
    });
  return postcodeLoading;
}
export function PropertyFields({
  initial,
  properties,
  commonPasswordFor,
}: {
  initial?: Property | null;
  properties: Property[];
  commonPasswordFor: (
    buildingKey: string,
    address: string,
  ) => Promise<string | undefined>;
}) {
  const [category, setCategory] = useState(initial?.category || "BUILDING");
  const [photos, setPhotos] = useState<string[]>(initial?.photos || []);
  const [photosReadPending, setPhotosReadPending] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [dealType, setDealType] = useState(initial?.dealType || "SALE");
  const [address, setAddress] = useState(initial?.address || "");
  const [region, setRegion] = useState(initial?.region || "");
  const [buildingKey, setBuildingKey] = useState(
    initial?.buildingKey || initial?.address || "",
  );
  const [commonPassword, setCommonPassword] = useState(
    initial?.commonPassword || "",
  );
  const [tenant, setTenant] = useState(initial?.listedByTenant || false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const searchContainer = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);
  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setPhotoError("");
    const selected = Array.from(files);
    if (photos.length + selected.length > 5) {
      setPhotoError("사진은 최대 5장까지 등록할 수 있습니다.");
      return;
    }
    if (selected.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      setPhotoError("JPG, PNG, WebP 사진을 선택해 주세요.");
      return;
    }
    if (selected.some((file) => file.size > 2 * 1024 * 1024)) {
      setPhotoError("사진 한 장의 크기는 2MB 이하여야 합니다.");
      return;
    }
    setPhotosReadPending(true);
    try {
      const results = await Promise.all(selected.map((file) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const value = String(reader.result);
          const preview = new Image();
          preview.onload = () => resolve(value);
          preview.onerror = () => reject(new Error("사진 파일을 확인할 수 없습니다. 다른 사진을 선택해 주세요."));
          preview.src = value;
        };
        reader.onerror = () => reject(new Error("사진을 읽지 못했습니다. 다시 선택해 주세요."));
        reader.readAsDataURL(file);
      })));
      setPhotos((current) => [...current, ...results]);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "사진을 불러오지 못했습니다.");
    } finally {
      setPhotosReadPending(false);
    }
  }
  async function searchAddress() {
    setSearchError("");
    setSearching(true);
    try {
      await loadPostcode();
      if (!searchContainer.current || !window.daum) return;
      new window.daum.Postcode({
        width: "100%",
        height: 420,
        oncomplete: (data) => {
          const key =
            data.buildingCode ||
            data.roadAddress ||
            data.jibunAddress ||
            data.address;
          setAddress(data.roadAddress || data.jibunAddress || data.address);
          setRegion(
            [data.sido, data.sigungu, data.bname].filter(Boolean).join(" "),
          );
          setBuildingKey(key);
          setSearching(false);
          setCommonPassword(
            properties.find((p) => (p.buildingKey || p.address) === key)
              ?.commonPassword || "",
          );
          const currentRequest = ++requestId.current;
          setLookupBusy(true);
          void commonPasswordFor(
            key,
            data.roadAddress || data.jibunAddress || data.address,
          )
            .then((password) => {
              if (
                currentRequest === requestId.current &&
                password !== undefined
              )
                setCommonPassword(password);
            })
            .catch(() =>
              setSearchError(
                "건물 비밀번호를 확인하지 못했습니다. 주소 검색을 다시 시도해 주세요.",
              ),
            )
            .finally(() => {
              if (currentRequest === requestId.current) setLookupBusy(false);
            });
        },
      }).embed(searchContainer.current);
    } catch (e) {
      setSearching(false);
      setSearchError(e instanceof Error ? e.message : "주소 검색 오류");
    }
  }
  const field = (
    name: keyof Property,
    label: string,
    type = "text",
    required = false,
    min?: string,
  ) => (
    <label key={name} className="field">
      {label}
      {["price", "deposit", "monthlyRent", "managementFee", "premium", "insuranceLimit"].includes(name) ? (
        <MoneyInput
          key={name}
          name={name}
          required={required}
          defaultValue={initial?.[name] == null ? undefined : String(initial[name])}
        />
      ) : (
        <input
          className="input"
          name={name}
          type={type}
          required={required}
          min={min}
          max={["roomCount", "bathroomCount", "parkingSpaces"].includes(name) ? 100000 : undefined}
          step={
            type === "number"
              ? ["area", "contractArea"].includes(name)
                ? "0.01"
                : "1"
              : undefined
          }
          defaultValue={
            initial?.[name] == null ? undefined : String(initial[name])
          }
        />
      )}
    </label>
  );
  return (
    <>
      <input
        type="hidden"
        name="buildingLookupPending"
        value={String(lookupBusy)}
      />
      <input type="hidden" name="photos" value={JSON.stringify(photos)} />
      <input type="hidden" name="photosReadPending" value={String(photosReadPending)} />
      {field("title", "매물명", "text", true)}
      <div className="grid grid-cols-2 gap-4">
        <label className="field">
          매물 유형
          <select
            aria-label="매물 유형"
            name="category"
            className="input"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {Object.entries(categories).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          거래 유형
          <select
            aria-label="거래 유형"
            name="dealType"
            className="input"
            value={dealType}
            onChange={(e) => setDealType(e.target.value)}
          >
            {Object.entries(dealTypes).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        소재지
        <div className="flex gap-2">
          <input
            aria-label="소재지"
            name="address"
            className="input"
            value={address}
            readOnly
            required
            placeholder="주소 검색으로 도로명·지번 선택"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => void searchAddress()}
          >
            주소 검색
          </Button>
        </div>
      </label>
      <div hidden={!searching} className="rounded-lg border p-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setSearching(false)}
        >
          검색 닫기
        </Button>
        <div ref={searchContainer} className="min-h-[420px]" />
      </div>
      {searchError && (
        <p role="alert" className="text-sm text-red-600">
          {searchError}
        </p>
      )}
      <input type="hidden" name="region" value={region} />
      <input type="hidden" name="buildingKey" value={buildingKey} />
      {region && <p className="text-sm text-primary">지역: {region}</p>}
      {field("detailAddress", "동·층·호 등 상세주소")}
      <div className="grid grid-cols-2 gap-4">
        <label className="field">
          건축물 용도
          <select name="buildingUse" className="input" defaultValue={initial?.buildingUse || ""}>
            <option value="">미확인</option>
            {initial?.buildingUse && !buildingUses.includes(initial.buildingUse) && <option value={initial.buildingUse}>{initial.buildingUse}</option>}
            {buildingUses.map((use) => <option key={use} value={use}>{use}</option>)}
          </select>
        </label>
        {field("approvalDate", "사용승인일", "date")}
        {field("parkingSpaces", "주차 가능 대수", "number", false, "0")}
        {category === "RETAIL" && field("premium", "권리금 (원)", "number", false, "0")}
      </div>
      <fieldset className="rounded-lg border border-slate-200 p-4">
        <legend className="px-1 font-semibold">방 · 화장실 및 건축물 정보</legend>
        <div className="grid grid-cols-2 gap-4">
          {field("roomCount", "방 개수", "number", false, "0")}
          <label className="field">
            위반건축물 여부
            <select
              name="isIllegalBuilding"
              className="input"
              defaultValue={initial?.isIllegalBuilding == null ? "" : String(initial.isIllegalBuilding)}
            >
              <option value="">미확인</option>
              <option value="false">해당 없음</option>
              <option value="true">위반건축물</option>
            </select>
          </label>
          {field("bathroomCount", "화장실 개수", "number", false, "0")}
          <label className="field">
            화장실 남녀 구분
            <select name="bathroomType" className="input" defaultValue={initial?.bathroomType || ""}>
              <option value="">미확인</option>
              {Object.entries(bathroomTypes).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="coBrokerage" defaultChecked={initial?.coBrokerage || false} />
        공동중개 매물
      </label>
      <div className="grid grid-cols-2 gap-4">
        {field("area", "전용면적 (m²)", "number", true, "0.01")}
        {field("contractArea", "계약면적 (m²)", "number", false, "0.01")}
        {field("floor", "해당 층", "number", false, "-20")}
        {field("totalFloors", "전체 층수", "number", false, "1")}
        {dealType === "SALE" ? (
          field("price", "매매가 (원)", "number", true, "0")
        ) : (
          <>
            {field("deposit", "보증금 (원)", "number", true, "0")}
            {dealType !== "JEONSE" &&
              field(
                "monthlyRent",
                dealType === "YEARLY"
                  ? "연세 · 연간 임대료 (원)"
                  : dealType === "SHORT_TERM"
                    ? "단기 월 임대료 (원)"
                    : "월세 (원)",
                "number",
                true,
                "0",
              )}
          </>
        )}
        {field("managementFee", "월 관리비 (원)", "number", false, "0")}
        <label className="field">
          방향
          <select
            aria-label="방향"
            name="direction"
            className="input"
            defaultValue={initial?.direction || ""}
          >
            <option value="">미확인</option>
            {Object.entries(directions).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {dealType === "JEONSE" &&
          field(
            "insuranceLimit",
            "보증보험 한도금액 (원)",
            "number",
            false,
            "0",
          )}
      </div>
      <fieldset disabled={lookupBusy} className="grid grid-cols-2 gap-4">
        <label className="field">
          공동현관 비밀번호
          <input
            type="text"
            autoComplete="off"
            name="commonPassword"
            className="input"
            value={commonPassword}
            onChange={(e) => setCommonPassword(e.target.value)}
          />
        </label>
        {field("unitPassword", "세대 비밀번호")}
      </fieldset>
      <p className="text-sm text-slate-500">
        {lookupBusy
          ? "같은 건물의 비밀번호 확인 중…"
          : "공동현관 비밀번호를 변경하면 같은 사무실의 동일 건물 매물에 함께 반영됩니다."}
      </p>
      <fieldset className="space-y-4 rounded-lg border border-slate-200 p-4">
        <legend className="px-1 font-semibold">임대인 · 임차인 정보</legend>
        <div className="grid grid-cols-2 gap-4">
          {field("landlordName", "임대인 성함")}
          {field("landlordPhone", "임대인 연락처", "tel")}
          {field("tenantName", "임차인 성함")}
          {field("tenantPhone", "임차인 연락처", "tel")}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="listedByTenant"
            checked={tenant}
            onChange={(e) => setTenant(e.target.checked)}
          />
          임차인이 내놓는 매물 · 중도 퇴실
        </label>
        <label className="field">
          임대차 만기 날짜
          <input
            type="date"
            name="expiryDate"
            className="input disabled:bg-slate-100"
            disabled={!tenant}
            required={tenant}
            defaultValue={initial?.expiryDate || ""}
          />
        </label>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">광고 중인 매체</legend>
        <div className="flex flex-wrap gap-4">
          {Object.entries(advertisingChannels).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="advertisingChannels"
                value={key}
                defaultChecked={initial?.advertisingChannels?.includes(key)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        매물 설명
        <textarea
          className="input h-24 py-3"
          name="description"
          defaultValue={initial?.description}
        />
      </label>
      <fieldset className="space-y-3 rounded-lg border border-slate-200 p-4">
        <legend className="px-1 font-semibold">매물 사진 ({photos.length}/5)</legend>
        <p className="text-xs text-slate-500">JPG, PNG, WebP · 장당 2MB 이하 · 첫 번째 사진이 대표 사진으로 표시됩니다.</p>
        {photos.length > 0 && <div className="grid grid-cols-3 gap-3">
          {photos.map((photo, index) => <div key={`${index}-${photo.slice(-20)}`} className="overflow-hidden rounded-lg border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={`등록 사진 ${index + 1}`} className="aspect-square w-full object-cover" />
            <button type="button" className="flex w-full items-center justify-center gap-1 py-2 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50" disabled={photosReadPending} onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))} aria-label={`사진 ${index + 1} 삭제`}>
              <Trash2 size={13} /> 삭제
            </button>
          </div>)}
        </div>}
        <label className="field">
          사진 추가
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={photosReadPending || photos.length >= 5} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2" onChange={(event) => { void addPhotos(event.target.files); event.target.value = ""; }} />
        </label>
        {photosReadPending && <p role="status" className="text-xs text-slate-500">사진을 불러오는 중…</p>}
        {photoError && <p role="alert" className="text-sm text-red-600">{photoError}</p>}
      </fieldset>
    </>
  );
}
