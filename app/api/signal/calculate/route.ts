import { NextResponse } from "next/server";
import { snapshotSchema } from "@/lib/validation";
import { calculateSignal } from "@/lib/quant/calculateSignal";

export async function POST(request: Request) {
  const parsed = snapshotSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값을 확인해주세요.", details: parsed.error.flatten() }, { status: 400 });
  }
  return NextResponse.json({ signal: calculateSignal(parsed.data) });
}
