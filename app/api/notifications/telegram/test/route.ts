import { NextResponse } from "next/server";
import { getNotificationProvider } from "@/lib/notifications/providers";

export async function POST() {
  try {
    const provider = getNotificationProvider();
    const result = await provider.sendErrorAlert(
      "Telegram Test Successful — KOSPI Flow Signal",
      `telegram-test-${new Date().toISOString().slice(0, 16)}`,
    );
    return NextResponse.json({ ok: result.status !== "FAILED", ...result });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}
