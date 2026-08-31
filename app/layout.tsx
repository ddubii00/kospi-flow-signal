import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOSPI Flow Signal",
  description: "개인·외국인·선물 수급으로 만드는 KOSPI 지수 ETF 전략 신호",
  openGraph: {
    title: "KOSPI Flow Signal",
    description: "10:00 수급 신호, 10:10 확인, 15:10 성과 평가",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
