import { NextResponse } from "next/server";
import { getLabs } from "@/lib/query";

export async function GET() {
  try {
    const labs = await getLabs();
    return NextResponse.json({
      labs,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        labs: [],
        error: err instanceof Error ? err.message : "Failed to load labs",
      },
      { status: 500 },
    );
  }
}
