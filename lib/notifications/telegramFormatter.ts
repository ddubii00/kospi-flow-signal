import type { SignalNotificationPayload } from "@/lib/notifications/NotificationProvider";

const signed = (value: number, digits = 2) => `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;
const amount = (value: number) => `${value >= 0 ? "+" : ""}${Math.round(value).toLocaleString("ko-KR")}억`;

export function formatPreliminary(payload: SignalNotificationPayload) {
  const { snapshot, signal } = payload;
  const icon = signal.score > 0 ? "🟢" : signal.score < 0 ? "🔴" : "⚪";
  return [
    "[KOSPI FLOW]",
    "",
    `${new Date(snapshot.capturedAt).toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false })} KST`,
    "PRELIMINARY SIGNAL",
    "",
    `${icon} ${signal.grade}`,
    `Score ${signed(signal.score, 1)}`,
    `Confidence ${signal.confidence}`,
    "",
    `Foreign Spot ${amount(snapshot.foreignSpotNet)} / Z ${signed(snapshot.zForeignSpot ?? 0)}`,
    `Personal ${amount(snapshot.personalSpotNet)} / Z ${signed(snapshot.zPersonal ?? 0)}`,
    `Foreign Futures ${signed(snapshot.foreignFuturesNet, 0)} contracts / Z ${signed(snapshot.zForeignFutures ?? 0)}`,
    `KOSPI Morning ${signed(signal.features.morningReturn)}%`,
    `USD/KRW ${signed(signal.features.usdkrwReturn)}%`,
    "",
    "Status: WAITING FOR CONFIRMATION",
    "※ 주문 지시가 아닌 전략 신호 정보입니다.",
  ].join("\n");
}

export function formatConfirmed(payload: SignalNotificationPayload) {
  return `${formatPreliminary(payload).replace("PRELIMINARY SIGNAL", "✅ SIGNAL CONFIRMED")}\n\nAction: ${payload.signal.action}`;
}

export function formatCancelled(payload: SignalNotificationPayload) {
  return `[KOSPI FLOW]\n\n⚠️ SIGNAL CANCELLED\n\nPrevious: ${payload.signal.grade}\nAction: NO TRADE\n\n※ 주문 지시가 아닌 전략 신호 정보입니다.`;
}
