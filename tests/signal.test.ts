import { describe, expect, it } from "vitest";
import { calculateConfirmation, calculateSignal } from "@/lib/quant/calculateSignal";
import type { MarketSnapshot } from "@/lib/types";

const base: MarketSnapshot = {
  tradeDate: "2026-08-31",
  capturedAt: "2026-08-31T10:00:00+09:00",
  kospiPrevClose: 3200,
  kospiOpen: 3210,
  kospiCurrent: 3220,
  kospiTurnover: 7_000_000,
  personalSpotNet: -6000,
  foreignSpotNet: 5500,
  institutionSpotNet: 800,
  foreignFuturesNet: 3200,
  programNet: 1200,
  usdkrwOpen: 1385,
  usdkrwCurrent: 1381,
  advancers: 620,
  decliners: 240,
  samsungOpen: 118000,
  samsungCurrent: 118700,
  hynixOpen: 284000,
  hynixCurrent: 286500,
  dataSource: "MANUAL",
  zForeignSpot: 1.4,
  zPersonal: -1.6,
  zInstitution: .4,
  zForeignFutures: 1.2,
  zProgram: .8,
};

describe("calculateSignal", () => {
  it("외국인+, 개인-, 선물+이면 LONG 점수가 증가한다", () => {
    const signal = calculateSignal(base);
    expect(signal.score).toBeGreaterThanOrEqual(7);
    expect(signal.grade).toBe("STRONG LONG");
  });

  it("외국인-, 개인+, 선물-이면 INVERSE가 된다", () => {
    const signal = calculateSignal({ ...base, foreignSpotNet: -5500, personalSpotNet: 6000, foreignFuturesNet: -3200, programNet: -1200, institutionSpotNet: -800, kospiCurrent: 3195, usdkrwCurrent: 1390, zForeignSpot: -1.4, zPersonal: 1.6, zForeignFutures: -1.2 });
    expect(signal.score).toBeLessThanOrEqual(-7);
    expect(signal.grade).toBe("STRONG INVERSE");
  });

  it("외국인 현물과 선물 방향이 다르면 신뢰도가 낮아진다", () => {
    const signal = calculateSignal({ ...base, zForeignFutures: -1.2, foreignFuturesNet: -3200 });
    expect(signal.confidence).toBe("LOW");
    expect(signal.reasons.some((reason) => reason.includes("방향 불일치"))).toBe(true);
  });

  it("큰 방향 반전은 confirmation을 취소한다", () => {
    const preliminary = calculateSignal(base);
    const next = calculateSignal({ ...base, zForeignSpot: -1.4, zPersonal: 1.6, zForeignFutures: -1.2, foreignSpotNet: -5000, personalSpotNet: 6000, foreignFuturesNet: -3000, kospiCurrent: 3190, programNet: -1000, usdkrwCurrent: 1392 });
    expect(calculateConfirmation(preliminary, next)).toBe("CANCELLED");
  });
});
