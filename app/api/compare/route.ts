import { NextRequest, NextResponse } from "next/server";
import { compareAllModels } from "@/lib/ml/forecastEngine";
import { TrafficDataPoint } from "@/types/traffic";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { data?: TrafficDataPoint[] };

    if (!body || !Array.isArray(body.data) || body.data.length < 30) {
      return NextResponse.json(
        {
          error:
            "At least 30 valid daily traffic records are required to benchmark models.",
        },
        { status: 400 }
      );
    }

    const sanitizedData: TrafficDataPoint[] = body.data.map((pt) => ({
      date: String(pt.date),
      visitors: Math.max(0, Math.round(Number(pt.visitors) || 0)),
    }));

    const comparison = compareAllModels(sanitizedData);
    return NextResponse.json(comparison);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Model benchmarking failed.";
    return NextResponse.json(
      { error: "Failed to benchmark ML models.", details: message },
      { status: 500 }
    );
  }
}
