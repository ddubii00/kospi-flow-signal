import { NextResponse } from "next/server";
import { snapshotSchema } from "@/lib/validation";
import { calculateSignal } from "@/lib/quant/calculateSignal";

export async function POST(request: Request) {
  const configuredKey = process.env.COLLECTOR_API_KEY;
  if (!configuredKey) return NextResponse.json({ error: "COLLECTOR_API_KEY가 설정되지 않았습니다." }, { status: 503 });
  if (request.headers.get("x-api-key") !== configuredKey) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = snapshotSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid snapshot", details: parsed.error.flatten() }, { status: 400 });

  // Production DB persistence is enabled after DATABASE_URL and Prisma migrations are configured.
  const signal = calculateSignal({ ...parsed.data, dataSource: "COLLECTOR" });
  return NextResponse.json({ accepted: true, capturedAt: parsed.data.capturedAt, signal });
}
