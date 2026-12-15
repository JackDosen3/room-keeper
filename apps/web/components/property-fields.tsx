"use client";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "./ui/button";
import { MoneyInput } from "./money-input";
import { ArrowLeftRight, Camera, Contact, House, ImagePlus, KeyRound, Megaphone, Search, Trash2, Wallet } from "lucide-react";
import { formatDetailAddress, splitDetailAddress } from "@/lib/property-address";
import { convertArea } from "@/lib/property-area";
import { cn } from "@/lib/utils";
import styles from "./property-fields.module.css";
import {
  advertisingChannels,
  bathroomTypes,
  buildingUses,
  categories,
  dealTypes,
  directions,
  parkingAvailability,
  vatTypes,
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
function Row({ layout = "single", children }: {
  layout?: "single" | "pair" | "triple" | "identity" | "address" | "contacts" | "full";
  children: ReactNode;
}) {
  return <div className={cn(styles.row, layout !== "full" && styles[layout])}>{children}</div>;
}

function AreaRow({ name, label, initial }: {
  name: "area" | "contractArea";
  label: string;
  initial?: string | number | null;
}) {
  const [meters, setMeters] = useState(String(initial ?? ""));
  const [pyeong, setPyeong] = useState(() => convertArea(meters, "m2"));
  return (
    <Row layout="full">
      <div className={styles.field}>
        <span>{label}</span>
        <div className={cn(styles.area, "w-full")}>
          <label className="relative min-w-0">
            <input
              aria-label={label + " (m²)"}
              name={name}
              type="number"
              inputMode="decimal"
              className="input pr-12"
              required={name === "area"}
              min="0.01"
              max="9999999999"
              step="0.01"
              value={meters}
              onChange={(e) => {
                setMeters(e.target.value);
                setPyeong(convertArea(e.target.value, "m2"));
              }}
            />
            <span className="pointer-events-none absolute right-3 top-2.5 text-slate-500">m²</span>
          </label>
          <ArrowLeftRight size={15} className="text-slate-400" aria-hidden />
          <label className="relative min-w-0">
            <input
              aria-label={label + " (평)"}
              className="input pr-10"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={pyeong}
              onChange={(e) => {
                setPyeong(e.target.value);
                setMeters(convertArea(e.target.value, "pyeong"));
              }}
            />
            <span className="pointer-events-none absolute right-3 top-2.5 text-slate-500">평</span>
          </label>
        </div>
      </div>
    </Row>
  );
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
  const originalDetail = splitDetailAddress(initial?.detailAddress);
  const [building, setBuilding] = useState(originalDetail.building);
  const [unit, setUnit] = useState(originalDetail.unit);
  const detailAddress = building === originalDetail.building && unit === originalDetail.unit
    ? initial?.detailAddress ?? ""
    : formatDetailAddress(building, unit);
  const [parking, setParking] = useState(String(parkingAvailability(initial) ?? ""));
  const [spaces, setSpaces] = useState(String(initial?.parkingSpaces ?? ""));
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
    <label key={name} className={styles.field}>
      <span>{label}</span>
      {["price", "deposit", "monthlyRent", "managementFee", "premium", "insuranceLimit"].includes(name) ? (
        <MoneyInput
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
          max={type === "number" ? (name === "floor" || name === "totalFloors" ? 200 : 100000) : undefined}
          minLength={name === "title" ? 2 : undefined}
          maxLength={name === "title" ? 160 : type === "tel" ? 30 : type === "text" ? 100 : undefined}
          autoComplete={name === "unitPassword" ? "off" : undefined}
          defaultValue={initial?.[name] == null ? undefined : String(initial[name])}
        />
      )}
    </label>
  );
  const hasRent = dealType !== "SALE" && dealType !== "JEONSE";
  return (
    <div className={styles.editor}>
      <input type="hidden" name="buildingLookupPending" value={String(lookupBusy)} />
      <input type="hidden" name="photos" value={JSON.stringify(photos)} />
      <input type="hidden" name="photosReadPending" value={String(photosReadPending)} />
      <input type="hidden" name="region" value={region} />
      <input type="hidden" name="buildingKey" value={buildingKey} />
      <input type="hidden" name="detailAddress" value={detailAddress} />

      <section className={styles.section} aria-label="매물 기본 정보">
        <Row layout="identity">
          {field("title", "매물명", "text", true)}
          <label className={styles.field}>
            <span>매물 유형</span>
            <select
              name="category"
              className="input"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {Object.entries(categories).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>거래 유형</span>
            <select
              name="dealType"
              className="input"
              value={dealType}
              onChange={(event) => setDealType(event.target.value)}
            >
              {Object.entries(dealTypes).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
        </Row>
        <Row layout="address">
          <div className={styles.field}>
            <span><label htmlFor="property-address">소재지</label></span>
            <div className="flex w-full min-w-0 gap-2">
              <input
                id="property-address"
                name="address"
                className="input"
                value={address}
                title={address}
                readOnly
                placeholder="도로명·지번 주소"
              />
              <Button
                type="button"
                variant="outline"
                className="shrink-0 gap-1.5 px-3 text-primary"
                onClick={() => void searchAddress()}
              >
                <Search size={15} className="hidden sm:block" /> 주소 검색
              </Button>
            </div>
          </div>
          <label className={styles.field}>
            <span>동</span>
            <input
              className="input"
              name="building"
              value={building}
              maxLength={200}
              placeholder="101"
              onChange={(event) => setBuilding(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            <span>호수</span>
            <input
              className="input"
              name="unit"
              value={unit}
              maxLength={200}
              placeholder="1203"
              onChange={(event) => setUnit(event.target.value)}
            />
          </label>
        </Row>
        <div hidden={!searching} className="rounded-lg border p-2">
          <Button type="button" variant="ghost" onClick={() => setSearching(false)}>
            검색 닫기
          </Button>
          <div ref={searchContainer} className="min-h-[420px]" />
        </div>
        {searchError && <p role="alert" className="text-sm text-red-600">{searchError}</p>}
        <Row>
          <label className={styles.field}>
            <span>건축물 용도</span>
            <select name="buildingUse" className="input" defaultValue={initial?.buildingUse || ""}>
              <option value="">미확인</option>
              {initial?.buildingUse && !buildingUses.includes(initial.buildingUse) && (
                <option value={initial.buildingUse}>{initial.buildingUse}</option>
              )}
              {buildingUses.map((use) => <option key={use} value={use}>{use}</option>)}
            </select>
          </label>
        </Row>
      </section>

      <section className={styles.section} aria-labelledby="property-deal">
        <h3 id="property-deal" className={styles.heading}><Wallet size={18} />거래 조건 및 면적</h3>
        <Row layout={hasRent ? "triple" : "pair"}>
          {dealType === "SALE"
            ? field("price", "매매가 (원)", "number", true)
            : field("deposit", "보증금 (원)", "number", true)}
          {hasRent && field(
            "monthlyRent",
            dealType === "YEARLY" ? "연세 (원)" : dealType === "SHORT_TERM" ? "단기 월세 (원)" : "월세 (원)",
            "number",
            true,
          )}
          <label className={styles.field}>
            <span>부가세 여부</span>
            <select name="vatType" className="input" defaultValue={initial?.vatType || ""}>
              <option value="">미확인</option>
              {Object.entries(vatTypes).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
        </Row>
        {dealType === "JEONSE" && (
          <Row>{field("insuranceLimit", "보증보험 한도 (원)", "number")}</Row>
        )}
        <AreaRow name="contractArea" label="계약면적" initial={initial?.contractArea} />
        <AreaRow name="area" label="전용면적" initial={initial?.area} />
        <Row layout="pair">
          {field("floor", "해당 층", "number", false, "-20")}
          {field("totalFloors", "총층", "number", false, "1")}
        </Row>
        {category === "RETAIL" && <Row>{field("premium", "권리금 (원)", "number")}</Row>}
        <Row>{field("managementFee", "월 관리비 (원)", "number")}</Row>
      </section>

      <section className={styles.section} aria-labelledby="property-building">
        <h3 id="property-building" className={styles.heading}><House size={18} />구조 및 시설</h3>
        <Row layout="triple">
          {field("roomCount", "방 개수", "number", false, "0")}
          {field("bathroomCount", "화장실 개수", "number", false, "0")}
          <label className={styles.field}>
            <span>남녀 구분</span>
            <select name="bathroomType" className="input" defaultValue={initial?.bathroomType || ""}>
              <option value="">미확인</option>
              {Object.entries(bathroomTypes).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
        </Row>
        <Row>
          <label className={styles.field}>
            <span>방향</span>
            <select name="direction" className="input" defaultValue={initial?.direction || ""}>
              <option value="">미확인</option>
              {Object.entries(directions).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
        </Row>
        <Row layout="pair">
          <label className={styles.field}>
            <span>주차</span>
            <select
              className="input"
              name="parkingAvailable"
              value={parking}
              onChange={(event) => {
                const status = event.target.value;
                setParking(status);
                if (status === "false") setSpaces("0");
                else if (!status || spaces === "0") setSpaces("");
              }}
            >
              <option value="">미확인</option>
              <option value="true">가능</option>
              <option value="false">불가</option>
            </select>
          </label>
          <label className={styles.field}>
            <span>주차 대수</span>
            <input
              name="parkingSpaces"
              type="number"
              min="0"
              max="100000"
              className="input"
              value={spaces}
              onChange={(event) => {
                const count = event.target.value;
                setSpaces(count);
                if (count) setParking(String(Number(count) > 0));
              }}
            />
          </label>
        </Row>
        <Row>{field("approvalDate", "사용승인일", "date")}</Row>
        <Row>
          <label className={styles.field}>
            <span>위반건축물 여부</span>
            <select
              name="isIllegalBuilding"
              className="input"
              defaultValue={String(initial?.isIllegalBuilding ?? "")}
            >
              <option value="">미확인</option>
              <option value="false">해당 없음</option>
              <option value="true">위반건축물</option>
            </select>
          </label>
        </Row>
      </section>

      <section className={styles.section} aria-labelledby="property-photos">
        <h3 id="property-photos" className={styles.heading}>
          <Camera size={18} />매물 사진
          <span className="text-sm font-medium text-slate-500">{photos.length}/5</span>
        </h3>
        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {photos.map((photo, index) => (
              <div key={index + photo.slice(-20)} className="overflow-hidden rounded-lg border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt={`등록 사진 ${index + 1}`} className="aspect-square w-full object-cover" />
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-1 py-2 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  disabled={photosReadPending}
                  onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                  aria-label={`사진 ${index + 1} 삭제`}
                >
                  <Trash2 size={13} /> 삭제
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
          <label className={cn(
            "inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus-within:ring-2 focus-within:ring-primary",
            photosReadPending || photos.length >= 5 ? "opacity-50" : "cursor-pointer hover:border-primary hover:text-primary",
          )}>
            <ImagePlus size={16} /> 사진 추가
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={photosReadPending || photos.length >= 5}
              className="sr-only"
              onChange={(event) => { void addPhotos(event.target.files); event.target.value = ""; }}
            />
          </label>
          <p className="break-keep text-xs leading-5 text-slate-500">
            JPG, PNG, WebP · 장당 2MB 이하 · 첫 번째 사진이 대표 사진으로 표시됩니다.
          </p>
        </div>
        {photosReadPending && <p role="status" className="text-xs text-slate-500">사진을 불러오는 중…</p>}
        {photoError && <p role="alert" className="text-sm text-red-600">{photoError}</p>}
      </section>

      <fieldset disabled={lookupBusy} className={styles.section} aria-labelledby="property-access">
        <h3 id="property-access" className={styles.heading}><KeyRound size={18} />출입 정보</h3>
        <Row>
          <label className={styles.field}>
            <span>공동현관 비밀번호</span>
            <input
              type="text"
              autoComplete="off"
              name="commonPassword"
              className="input"
              maxLength={100}
              value={commonPassword}
              onChange={(event) => setCommonPassword(event.target.value)}
            />
          </label>
        </Row>
        <p className={cn(styles.indented, "-mt-1 text-xs leading-5 text-slate-500")}>
          {lookupBusy
            ? "같은 건물의 비밀번호 확인 중…"
            : "변경하면 같은 사무실에서 관리하는 동일 건물의 매물에 함께 반영됩니다."}
        </p>
        <Row>{field("unitPassword", "세대 비밀번호")}</Row>
      </fieldset>

      <section className={styles.section} aria-labelledby="property-contacts">
        <h3 id="property-contacts" className={styles.heading}><Contact size={18} />임대인 · 임차인 정보</h3>
        <Row layout="contacts">
          {field("landlordName", "임대인 성함")}
          {field("landlordPhone", "임대인 전화번호", "tel")}
          <label className={styles.field}>
            <span>통신사</span>
            <input
              className="input"
              name="landlordCarrier"
              list="property-carriers"
              maxLength={50}
              defaultValue={initial?.landlordCarrier}
              placeholder="선택 또는 입력"
            />
            <datalist id="property-carriers">
              {["SKT", "KT", "LG U+", "알뜰폰"].map((carrier) => <option key={carrier} value={carrier} />)}
            </datalist>
          </label>
        </Row>
        <Row layout="contacts">
          {field("tenantName", "임차인 성함")}
          {field("tenantPhone", "임차인 전화번호", "tel")}
        </Row>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
          <label className="flex min-h-8 items-center gap-2">
            <input
              type="checkbox"
              name="listedByTenant"
              checked={tenant}
              onChange={(event) => setTenant(event.target.checked)}
            />
            임차인이 내놓는 매물 · 중도 퇴실
          </label>
          <div hidden={!tenant}>
            <label className={styles.field}>
              <span>임대차 만기일</span>
              <input
                type="date"
                name="expiryDate"
                className="input"
                disabled={!tenant}
                required={tenant}
                defaultValue={initial?.expiryDate || ""}
              />
            </label>
          </div>
        </div>
        <label className="field">
          특이사항
          <textarea
            className="input h-24 resize-y py-3"
            name="specialNotes"
            maxLength={2000}
            defaultValue={initial?.specialNotes}
          />
        </label>
      </section>

      <section className={styles.section} aria-labelledby="property-advertising">
        <h3 id="property-advertising" className={styles.heading}><Megaphone size={18} />광고 및 공동중개</h3>
        <Row layout="full">
          <div className={styles.field} role="group" aria-labelledby="property-channels">
            <span id="property-channels">광고 중인 매체</span>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-2 sm:flex sm:flex-wrap sm:gap-x-6">
              {Object.entries(advertisingChannels).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-slate-800">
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
          </div>
        </Row>
        <div className="grid items-center gap-3 sm:grid-cols-[var(--label-width)_1fr]">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <input type="checkbox" name="coBrokerage" defaultChecked={initial?.coBrokerage || false} />
            공동중개 여부
          </label>
          <textarea
            className="input h-20 resize-y py-3"
            name="coBrokerageNotes"
            aria-label="공동중개 부동산 이름 및 특이사항"
            placeholder="부동산 이름 및 특이사항"
            maxLength={1000}
            defaultValue={initial?.coBrokerageNotes}
          />
        </div>
        <label className="field mt-2">
          매물 설명
          <textarea
            className="input h-32 resize-y py-3"
            name="description"
            maxLength={10000}
            defaultValue={initial?.description}
          />
        </label>
      </section>
    </div>
  );
}
