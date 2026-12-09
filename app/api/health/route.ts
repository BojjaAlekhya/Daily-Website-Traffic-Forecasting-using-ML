import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "Daily Website Traffic Forecasting Using Machine Learning",
    inferenceRuntime: "vercel-serverless-typescript",
    timestamp: new Date().toISOString(),
  });
}
