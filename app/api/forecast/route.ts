import { NextRequest, NextResponse } from "next/server";
import { runForecastPipeline } from "@/lib/ml/forecastEngine";
import {
  ForecastHorizon,
  ModelType,
  TrafficDataPoint,
} from "@/types/traffic";

export const runtime = "nodejs";

const VALID_MODELS = new Set<ModelType>([
  "linear_regression",
  "random_forest",
  "gradient_boosting",
]);

interface ForecastRequestBody {
  data?: TrafficDataPoint[];
  model?: ModelType;
  horizon?: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ForecastRequestBody;

    if (!body || !Array.isArray(body.data)) {
      return NextResponse.json(
        { error: "Invalid request payload: 'data' array is required." },
        { status: 400 }
      );
    }

    if (body.data.length < 30) {
      return NextResponse.json(
        {
          error: "Insufficient historical data for forecasting.",
          details:
            "At least 30 daily data points are required to construct lag-14 features and chronological validation splits.",
        },
        { status: 400 }
      );
    }

    const model: ModelType =
      body.model && VALID_MODELS.has(body.model)
        ? body.model
        : "gradient_boosting";

    const horizon: ForecastHorizon = body.horizon === 30 ? 30 : 7;

    const sanitizedData: TrafficDataPoint[] = [];
    for (const item of body.data) {
      if (
        !item ||
        typeof item.date !== "string" ||
        typeof item.visitors !== "number" ||
        !Number.isFinite(item.visitors) ||
        item.visitors < 0
      ) {
        return NextResponse.json(
          {
            error: "Invalid data point encountered.",
            details:
              "Each record must contain a valid 'date' string and non-negative numeric 'visitors'.",
          },
          { status: 400 }
        );
      }
      sanitizedData.push({
        date: item.date,
        visitors: Math.round(item.visitors),
      });
    }

    // Optional external FastAPI ML microservice bridge (for local Python experimentation)
    const externalUrl = process.env.ML_SERVICE_URL?.trim();
    if (externalUrl) {
      try {
        const pyRes = await fetch(`${externalUrl.replace(/\/$/, "")}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: sanitizedData, model, horizon }),
          signal: AbortSignal.timeout(8000),
        });
        if (pyRes.ok) {
          const pyJson = await pyRes.json();
          return NextResponse.json({
            ...pyJson,
            engine: "fastapi-python",
          });
        }
      } catch {
        // Gracefully fall back to built-in Vercel serverless TypeScript ML engine
      }
    }

    const result = runForecastPipeline(sanitizedData, model, horizon);

    return NextResponse.json({
      ...result,
      engine: "vercel-serverless-ts",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected forecasting failure.";
    return NextResponse.json(
      { error: "Forecasting pipeline failed.", details: message },
      { status: 500 }
    );
  }
}
