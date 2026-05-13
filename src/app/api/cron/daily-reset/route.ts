import { NextResponse } from "next/server";

import { resetAllDailies } from "@/app/quests/actions";
import { getCronSecret } from "@/lib/env";

// Vercel Cron calls this at 08:00 UTC (midnight PST). The Authorization
// header must match CRON_SECRET env var to prevent unauthorized triggers.
export async function POST(request: Request) {
  const secret = getCronSecret();
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await resetAllDailies();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Daily reset failed:", error);
    return NextResponse.json({ error: "Reset failed" }, { status: 500 });
  }
}
