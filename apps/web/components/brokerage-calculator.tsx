"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import {
  brokerageDeals, brokerageProperties, brokerageRegions, brokerageRuleUrl,
  calculateBrokerage, type BrokerageInput,
} from "@/lib/brokerage";
import { MoneyInput } from "./money-input";

const won = (value: number) => value.toLocaleString("ko-KR") + "원";
const percent = (bps: number) => bps / 100 + "%";
const amount = (value: string) => /^\d+$/.test(value) ? Number(value) : NaN;

export function BrokerageCalculator() {
  const [region, setRegion] = useState<BrokerageInput["region"]>("서울특별시");
  const [property, setProperty] = useState<BrokerageInput["property"]>("housing");
  const [deal, setDeal] = useState<BrokerageInput["deal"]>("sale");
  const [amounts, setAmounts] = useState({
    price: "800000000", jeonse: "300000000", deposit: "10000000", monthly: "1000000", yearly: "12000000",
  });
  const [selection, setSelection] = useState("auto");
  const [custom, setCustom] = useState("");
  const sale = deal === "sale" || deal === "exchange";
  const hasRent = !sale && deal !== "jeonse";
  const priceKey = sale ? "price" : hasRent ? "deposit" : "jeonse";
  const rentKey = deal === "yearly" ? "yearly" : "monthly";
  const input = {
    region, property, deal, amount: amount(amounts[priceKey]),
    rent: hasRent ? amount(amounts[rentKey]) : undefined,
  };
  const automatic = calculateBrokerage(input);
  const limit = automatic.maxRateBps;
  const customBps = /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(custom) ? Math.round(Number(custom) * 100) : NaN;
  const result = automatic.error !== undefined || selection === "auto"
    ? automatic
    : calculateBrokerage({ ...input, rateBps: selection === "custom" ? customBps : Number(selection) });
  const ordinance = "https://www.law.go.kr/자치법규/" + region + brokerageRegions[region].ordinance;

  const moneyField = (name: keyof typeof amounts, label: string) => (
    <label key={name} className="field min-w-0">
      {label} (원)
      <MoneyInput
        name={name}
        defaultValue={amounts[name]}
        onValueChange={(value) => setAmounts((current) => ({ ...current, [name]: value }))}
      />
    </label>
  );
  return (
    <section className="card min-w-0 p-5 sm:p-7">
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
          <Wallet size={22} aria-hidden />
        </span>
        <div>
          <h2 className="section-title">중개보수 계산기</h2>
          <p className="mt-1 text-xs text-slate-500">거래 조건에 맞춰 상한요율과 한도액을 적용합니다.</p>
        </div>
      </div>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field min-w-0">
            중개사무소 지역
            <select className="input" value={region} onChange={(event) => setRegion(event.target.value as typeof region)}>
              {Object.keys(brokerageRegions).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="field min-w-0">
            매물 종류
            <select className="input" value={property} onChange={(event) => {
              setProperty(event.target.value as typeof property);
              setSelection("auto");
            }}>
              {Object.entries(brokerageProperties).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        {(property === "officetel" || property === "otherOfficetel") && (
          <p className="break-keep rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
            전용 85㎡ 이하이고 상하수도를 갖춘 전용 입식 부엌, 전용 수세식 화장실과 목욕시설을 모두 갖춘 경우에만 ‘요건 충족’을 선택하세요.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="field min-w-0">
            거래 유형
            <select className="input" value={deal} onChange={(event) => {
              setDeal(event.target.value as typeof deal);
              setSelection("auto");
            }}>
              {Object.entries(brokerageDeals).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {moneyField(priceKey, sale ? (deal === "exchange" ? "두 매물 중 높은 가격" : "매매가") : "보증금")}
          {hasRent && moneyField(rentKey, deal === "yearly" ? "연세 (12개월분)" : "월세")}
          <label className={hasRent || selection === "custom" ? "field min-w-0" : "field min-w-0 sm:col-span-2"}>
            적용 요율
            <select className="input" value={selection} onChange={(event) => setSelection(event.target.value)}>
              <option value="auto">상한 자동 적용{limit !== undefined && ` · ${percent(limit)}`}</option>
              {Array.from({ length: 18 }, (_, index) => 90 - index * 5)
                .filter((bps) => bps <= (limit ?? 0) || selection === String(bps))
                .map((bps) => <option key={bps} value={bps} disabled={bps > (limit ?? 0)}>협의 {percent(bps)}</option>)}
              <option value="custom">직접 입력</option>
            </select>
          </label>
          {selection === "custom" && (
            <label className="field min-w-0">
              협의 요율 (%)
              <input className="input" type="text" inputMode="decimal" placeholder={`최대 ${(limit ?? 0) / 100}%`}
                value={custom} onChange={(event) => setCustom(event.target.value)} />
            </label>
          )}
        </div>
      </div>
      <div className="mt-6" aria-live="polite" aria-atomic="true">
        {result.error !== undefined ? (
          <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{result.error}</p>
        ) : (
          <div className="rounded-xl bg-blue-50 p-4 tabular-nums sm:p-5">
            <p className="text-sm text-blue-700">예상 중개보수 · 한쪽 의뢰인 기준 · 부가세 별도</p>
            <p className="mt-1 break-all text-3xl font-bold text-blue-800">{won(result.fee)}</p>
            <dl className="mt-4 space-y-2 border-t border-blue-100 pt-4 text-sm">
              <div className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-slate-600">거래금액</dt>
                <dd className="font-semibold">{won(result.base)}</dd>
              </div>
              {hasRent && (
                <div className="text-right text-xs text-slate-500">
                  보증금 + {deal === "yearly" ? "(연세 ÷ 12)" : "월세"} × {result.multiplier}
                  {result.multiplier === 70 && " (100배 환산 시 5천만원 미만)"}
                </div>
              )}
              <div className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-slate-600">적용 요율</dt>
                <dd className="font-semibold">{percent(result.rateBps)} · 상한 {percent(result.maxRateBps)}</dd>
              </div>
              {result.cap !== undefined && (
                <div className="flex flex-wrap justify-between gap-x-3">
                  <dt className="text-slate-600">한도액</dt>
                  <dd className="font-semibold">{won(result.cap)}{result.capped && " 적용"}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
      <p className="mt-3 break-keep text-xs leading-5 text-slate-500">
        {deal === "yearly" && "연세는 12개월로 나눈 월세 기준 추정액입니다. "}
        {property === "housing" ? (
          <>시행규칙 상한 기준의 예상액입니다. 실제 보수는{" "}
            <a className="underline underline-offset-2" href={ordinance} target="_blank" rel="noreferrer">{region} 조례</a>
            의 한도 안에서 협의하세요. 같은 요율을 쓰는 지역은 결과가 같습니다.</>
        ) : "주택 외 매물은 전국 공통 상한을 적용합니다. 실제 보수는 사무소 게시 요율 한도 안에서 협의하세요."}
        {" "}<a className="underline underline-offset-2" href={brokerageRuleUrl} target="_blank" rel="noreferrer">시행규칙 제20조</a>
      </p>
    </section>
  );
}
