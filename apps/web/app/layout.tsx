import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "룸키퍼 · 부동산 업무의 새로운 기준",
  description:
    "매물부터 고객, 계약까지. 중개 업무를 하나의 공간에서 관리하세요.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
