import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleNotificationProvider, DisabledNotificationProvider, TelegramNotificationProvider } from "@/lib/notifications/providers";
import { calculateSignal } from "@/lib/quant/calculateSignal";
import type { MarketSnapshot } from "@/lib/types";

const snapshot: MarketSnapshot = {
  tradeDate: "2026-08-31", capturedAt: "2026-08-31T10:00:00+09:00", kospiPrevClose: 3200, kospiOpen: 3210, kospiCurrent: 3220,
  kospiTurnover: 7000000, personalSpotNet: -6000, foreignSpotNet: 5500, institutionSpotNet: 800, foreignFuturesNet: 3200, programNet: 1200,
  usdkrwOpen: 1385, usdkrwCurrent: 1381, advancers: 620, decliners: 240, samsungOpen: 118000, samsungCurrent: 118700, hynixOpen: 284000, hynixCurrent: 286500,
  dataSource: "MANUAL", zForeignSpot: 1.4, zPersonal: -1.6, zInstitution: .4, zForeignFutures: 1.2, zProgram: .8,
};
const payload = { snapshot, signal: calculateSignal(snapshot), idempotencyKey: "2026-08-31-preliminary-v1-waiting" };

afterEach(() => vi.restoreAllMocks());

describe("notification providers", () => {
  it("disabled provider는 발송하지 않는다", async () => expect((await new DisabledNotificationProvider().sendPreliminarySignal()).status).toBe("DISABLED"));
  it("console provider는 dry run을 기록한다", async () => expect((await new ConsoleNotificationProvider().sendPreliminarySignal(payload)).status).toBe("DRY_RUN"));
  it("동일 idempotency key의 Telegram 중복 발송을 막는다", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    const provider = new TelegramNotificationProvider("token", "chat");
    expect((await provider.sendPreliminarySignal(payload)).status).toBe("SENT");
    expect((await provider.sendPreliminarySignal(payload)).status).toBe("DUPLICATE");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
