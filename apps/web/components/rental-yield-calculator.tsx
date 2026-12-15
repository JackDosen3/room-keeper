"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { calculateRentalYield } from "@/lib/rental-yield";
import { MoneyInput } from "./money-input";

function readAmount(value: string) {
  return /^\d+$/.test(value) ? Number(value) : NaN;
}

function IncomeRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
      <dt className="text-slate-600">{label}</dt>
      <dd className={value < 0 ? "font-semibold text-rose-700" : "font-semibold"}>
        {value.toLocaleString("ko-KR", { maximumFractionDigits: 0 })}원
      </dd>
    </div>
  );
}

export function RentalYieldCalculator() {
  const [amounts, setAmounts] = useState({
    salePrice: "1500000000",
    deposit: "100000000",
    monthlyRent: "5000000",
    principal: "",
  });
  const [hasLoan, setHasLoan] = useState(false);
  const [rate, setRate] = useState("");
  const result = calculateRentalYield({
    salePrice: readAmount(amounts.salePrice),
    deposit: readAmount(amounts.deposit),
    monthlyRent: readAmount(amounts.monthlyRent),
    loan: hasLoan
      ? { principal: readAmount(amounts.principal), annualRate: rate === "" ? NaN : Number(rate) }
      : undefined,
  });

  const amountField = (name: keyof typeof amounts, label: string) => (
    <label className="field min-w-0">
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
        <span className="rounded-lg bg-emerald-50 p-2.5 text-primary">
          <TrendingUp size={22} aria-hidden />
        </span>
        <div>
          <h2 className="section-title">임대 수익률 계산기</h2>
          <p className="mt-1 text-xs text-slate-500">연 수익을 본인 실투자금으로 나눠 계산합니다.</p>
        </div>
      </div>
      <div className="space-y-4">
        {amountField("salePrice", "매매가")}
        <div className="grid gap-4 sm:grid-cols-2">
          {amountField("deposit", "보증금")}
          {amountField("monthlyRent", "월 임대료")}
        </div>
        <fieldset className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          <legend className="sr-only">대출 여부</legend>
          {[false, true].map((enabled) => (
            <label key={String(enabled)} className="cursor-pointer">
              <input
                type="radio"
                className="peer sr-only"
                name="rentalLoan"
                checked={hasLoan === enabled}
                onChange={() => setHasLoan(enabled)}
              />
              <span className="block rounded-md py-2 text-center text-sm font-medium text-slate-500 peer-checked:bg-white peer-checked:text-primary peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                {enabled ? "대출 있음" : "대출 없음"}
              </span>
            </label>
          ))}
        </fieldset>
        {hasLoan && (
          <div className="grid gap-4 sm:grid-cols-2">
            {amountField("principal", "대출 금액")}
            <label className="field min-w-0">
              대출 연이율 (%)
              <input
                type="number"
                inputMode="decimal"
                className="input"
                min="0"
                max="100"
                step="any"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
              />
            </label>
          </div>
        )}
      </div>
      <div className="mt-6" aria-live="polite" aria-atomic="true">
        {result.error !== undefined ? (
          <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{result.error}</p>
        ) : (
          <div className="rounded-xl bg-emerald-50 p-4 tabular-nums sm:p-5">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
              {hasLoan && (
                <div>
                  <p className="text-sm text-slate-600">대출 전 연 수익률</p>
                  <p className="mt-1 break-all text-2xl font-semibold text-slate-600">{result.yieldWithoutLoan.toFixed(2)}%</p>
                </div>
              )}
              <div className={result.annualYield < 0 ? "text-rose-700" : "text-primary"}>
                <p className="text-sm">{hasLoan ? "대출 후 연 수익률" : "예상 연 수익률"}</p>
                <p className="mt-1 break-all text-3xl font-bold">{result.annualYield.toFixed(2)}%</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2 border-t border-emerald-100 pt-4 text-sm">
              <IncomeRow label="본인 실투자금" value={result.invested} />
              {hasLoan && <IncomeRow label="연 대출 이자" value={result.annualInterest} />}
              <IncomeRow label={hasLoan ? "이자 차감 후 월 수익" : "월 수익"} value={result.monthlyIncome} />
              <IncomeRow label={hasLoan ? "이자 차감 후 연 수익" : "연 수익"} value={result.annualIncome} />
            </dl>
          </div>
        )}
      </div>
      <p className="mt-3 break-keep text-xs leading-5 text-slate-500">
        매매가에서 보증금{hasLoan ? "과 대출금" : ""}을 뺀 금액이 본인 실투자금입니다.{" "}
        {hasLoan && "원금 상환 없이 1년간 같은 금리로 이자만 낸다고 가정합니다. "}
        세금·관리비·공실 비용은 제외합니다.
      </p>
    </section>
  );
}
