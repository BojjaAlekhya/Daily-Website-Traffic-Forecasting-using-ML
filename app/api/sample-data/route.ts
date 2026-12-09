import { NextResponse } from "next/server";
import { generateSyntheticTraffic } from "@/lib/sampleData";

export const runtime = "nodejs";

export async function GET() {
  const data = generateSyntheticTraffic(400);
  return NextResponse.json({
    name: "Synthetic Website Traffic (400 Days)",
    isDemo: true,
    data,
    cleaningReport: {
      originalRows: data.length,
      validRows: data.length,
      missingValuesHandled: 0,
      duplicateDatesMerged: 0,
      gapsFilled: 0,
      droppedRows: 0,
      startDate: data[0].date,
      endDate: data[data.length - 1].date,
      warnings: [],
    },
  });
}
