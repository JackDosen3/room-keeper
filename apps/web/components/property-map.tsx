"use client";
import { useEffect, useRef, useState } from "react";
import { MapPin, ExternalLink } from "lucide-react";
import { Property, price } from "@/lib/types";
// Kakao JavaScript SDK is a browser-loaded external SDK.
/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    kakao: any;
  }
}
export function PropertyMap({
  properties,
  demo,
  onSelect,
}: {
  properties: Property[];
  demo: boolean;
  onSelect: (p: Property) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [count, setCount] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
    if (!key) {
      setError(
        "지도를 사용하려면 Kakao JavaScript 키와 서비스 도메인을 설정해 주세요.",
      );
      return;
    }
    let disposed = false;
    let cleanup = () => {};
    let controller: AbortController | undefined;
    async function start() {
      const maps = window.kakao.maps;
      if (disposed || !container.current) return;
      const map = new maps.Map(container.current, {
        center: new maps.LatLng(37.518, 127.035),
        level: 8,
      });
      const cluster = new maps.MarkerClusterer({
        map,
        averageCenter: true,
        minLevel: 6,
      });
      const update = async () => {
        const bounds = map.getBounds(),
          sw = bounds.getSouthWest(),
          ne = bounds.getNorthEast();
        controller?.abort();
        controller = new AbortController();
        try {
          let items: Property[];
          if (demo) {
            items = properties.filter(
              (p) =>
                p.latitude != null &&
                p.longitude != null &&
                Number(p.latitude) >= sw.getLat() &&
                Number(p.latitude) <= ne.getLat() &&
                Number(p.longitude) >= sw.getLng() &&
                Number(p.longitude) <= ne.getLng(),
            );
            setTruncated(false);
          } else {
            const q = new URLSearchParams({
              sw_lat: String(sw.getLat()),
              sw_lng: String(sw.getLng()),
              ne_lat: String(ne.getLat()),
              ne_lng: String(ne.getLng()),
            });
            const res = await fetch("/api/properties/map?" + q, {
              signal: controller.signal,
            });
            if (!res.ok) throw new Error("지도 매물을 불러오지 못했습니다.");
            const data = await res.json();
            items = data.items;
            setTruncated(data.truncated);
          }
          if (disposed) return;
          cluster.clear();
          cluster.addMarkers(
            items.map((p) => {
              const marker = new maps.Marker({
                position: new maps.LatLng(
                  Number(p.latitude),
                  Number(p.longitude),
                ),
                title: p.title,
              });
              maps.event.addListener(marker, "click", () =>
                selectRef.current(p),
              );
              return marker;
            }),
          );
          setCount(items.length);
        } catch (e) {
          if (e instanceof Error && e.name !== "AbortError")
            setError(e.message);
        }
      };
      let timer: ReturnType<typeof setTimeout>;
      const idle = () => {
        clearTimeout(timer);
        timer = setTimeout(() => void update(), 250);
      };
      maps.event.addListener(map, "idle", idle);
      void update();
      cleanup = () => {
        clearTimeout(timer);
        maps.event.removeListener(map, "idle", idle);
        cluster.clear();
      };
    }
    const ready = () => window.kakao.maps.load(() => void start());
    let script = document.getElementById(
      "kakao-sdk",
    ) as HTMLScriptElement | null;
    if (window.kakao?.maps) ready();
    else if (script) script.addEventListener("load", ready, { once: true });
    else {
      script = document.createElement("script");
      script.id = "kakao-sdk";
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false&libraries=clusterer`;
      script.onload = ready;
      script.onerror = () =>
        setError(
          "지도 SDK를 불러오지 못했습니다. 키와 도메인 등록을 확인하세요.",
        );
      document.head.appendChild(script);
    }
    return () => {
      disposed = true;
      controller?.abort();
      cleanup();
      script?.removeEventListener("load", ready);
    };
  }, [properties, demo]);
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
      <div className="card relative min-h-[540px] overflow-hidden">
        <div ref={container} className="h-[600px] w-full" />
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100 p-10 text-center">
            <span className="mb-5 rounded-2xl bg-white p-5 text-primary shadow-sm">
              <MapPin size={32} />
            </span>
            <h3 className="text-lg font-bold">
              우리 사무실의 매물을 지도 위에
            </h3>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">
              {error}
            </p>
            <a
              href="https://developers.kakao.com/"
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex items-center gap-2 text-sm font-medium text-primary"
            >
              Kakao Developers <ExternalLink size={14} />
            </a>
          </div>
        ) : (
          <div className="absolute left-4 top-4 z-10 rounded-lg bg-white px-4 py-3 text-sm shadow">
            현재 영역 {count}개 매물{" "}
            {truncated && "· 500개 제한: 지도를 확대해 주세요."}
          </div>
        )}
      </div>
      <div className="card p-5">
        <h3 className="section-title">등록 매물</h3>
        <p className="mt-1 text-xs text-slate-400">
          마커 또는 목록을 선택해 상세 확인
        </p>
        <div className="mt-4 divide-y divide-slate-100">
          {properties.map((p) => (
            <button
              className="w-full py-4 text-left"
              key={p.id}
              onClick={() => onSelect(p)}
            >
              <div className="text-sm font-semibold">{p.title}</div>
              <div className="mt-1 text-xs text-slate-400">{p.address}</div>
              <div className="mt-2 text-sm text-primary">{price(p)}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
