"use client";

import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Building2, ClipboardList, FileText, MapPin, Printer, Text } from "lucide-react";
import { propertyBriefing } from "@/lib/property-briefing";
import type { Property } from "@/lib/types";

function Briefing({ brief }: { brief: ReturnType<typeof propertyBriefing> }) {
  const [includePhotos, setIncludePhotos] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const photos = includePhotos ? brief.photos.filter((src) => !failed.includes(src)) : [];
  const date = new Date().toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  });

  return (
    <>
      <div className="toolbar">
        <span className="preview"><FileText size={18} />브리핑 미리보기</span>
        {brief.photos.length > 0 && (
          <label>
            <input
              type="checkbox"
              checked={includePhotos}
              onChange={(event) => {
                setFailed([]);
                setIncludePhotos(event.target.checked);
              }}
            />
            매물 사진 포함
          </label>
        )}
        <button
          type="button"
          onClick={async (event) => {
            const doc = event.currentTarget.ownerDocument;
            await Promise.all(Array.from(doc.images, (img) => img.decode().catch(() => undefined)));
            doc.defaultView?.print();
          }}
        >
          <Printer size={17} />인쇄 · PDF 저장
        </button>
      </div>
      {failed.length > 0 && <p role="status">불러오지 못한 사진은 인쇄에서 제외됩니다.</p>}
      <main>
        <header>
          <div className="masthead">
            <span className="office"><Building2 size={20} />{brief.officeName || "매물 브리핑"}</span>
            <span className="date">{brief.officeName && <b>매물 브리핑</b>}{date}</span>
          </div>
          <div className="identity">
            <div>
              <div className="tags">
                <span>{brief.category}</span><span>{brief.dealType}</span>
              </div>
              <h1>{brief.title}</h1>
              <p className="address"><MapPin size={17} />{brief.address}</p>
            </div>
            <img className="skyline" src="/briefing-skyline.svg" alt="" />
          </div>
          <dl className="highlights">
            {brief.prices.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div>
              <dt>전용면적</dt>
              <dd>{brief.area.meters} <small>{brief.area.pyeong}</small></dd>
            </div>
          </dl>
        </header>

        {photos.length > 0 && (
          <div className="photos" data-count={photos.length} aria-label="매물 사진">
            {photos.map((src, index) => (
              <img
                key={index}
                src={src}
                referrerPolicy="no-referrer"
                alt={"매물 사진 " + (index + 1)}
                onError={() => setFailed((current) => [...current, src])}
              />
            ))}
          </div>
        )}
        <section className="details">
          <h2><ClipboardList size={19} />매물 상세</h2>
          <dl>
            {brief.facts.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className={value === "위반건축물" ? "warning" : undefined}>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        {brief.description && (
          <section className="description">
            <h2><Text size={19} />매물 설명</h2>
            <p>{brief.description}</p>
          </section>
        )}
      </main>
    </>
  );
}

export function openPropertyBriefing(property: Property, officeName?: string) {
  const popup = window.open("", "_blank");
  if (!popup) return false;
  const doc = popup.document;
  doc.open();
  doc.write(`<!doctype html><html lang="ko"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="stylesheet" href="/property-briefing.css">
    </head><body><div id="briefing"></div></body></html>`);
  doc.close();
  doc.title = property.title + " · 매물 브리핑";
  popup.opener = null;
  const root = createRoot(doc.getElementById("briefing")!);
  root.render(<Briefing brief={propertyBriefing(property, officeName)} />);
  popup.addEventListener("pagehide", () => root.unmount(), { once: true });
  return true;
}
