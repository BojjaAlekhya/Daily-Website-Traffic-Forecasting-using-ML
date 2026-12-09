# Daily Website Traffic Forecasting Using Machine Learning

A full-stack, Vercel-ready SaaS analytics web application that analyzes historical daily website traffic and forecasts future visitor volume using Machine Learning.

---

## Architecture & Serverless ML Design

The application runs **100% serverless on Vercel** with zero external database or continuously running Python server dependencies:

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React
- **Serverless Inference Backend**: Next.js API Routes (`app/api/forecast`, `app/api/compare`, `app/api/sample-data`, `app/api/health`) running pure-TypeScript ML models in `lib/ml/`
- **Client Persistence**: Uploaded datasets and model selections are stored in browser memory + `localStorage` (avoiding local filesystem persistence in serverless environments)
- **Offline ML & Experimentation (`ml/`)**: Includes standalone Python training (`ml/train_models.py`) and optional FastAPI service (`ml/predict_service.py`) built with Pandas, NumPy, and Scikit-learn

---

## Key Features

1. **Overview Dashboard (`/`)**
   - KPI cards: Total Visitors, Average Daily Visitors, Highest Traffic Day, Predicted Visitors for Tomorrow, and Traffic Growth (%)
   - Interactive date presets (`Last 30D`, `Last 90D`, `Last 180D`, `All Data`, `Custom Range`)
   - Combined historical + ML forecast chart and chronological validation snapshot

2. **CSV Data Upload & Cleaning (`/upload`)**
   - Drag-and-drop CSV upload supporting `date` and `visitors` columns (plus common aliases)
   - Detailed validation error reporting for invalid/insufficient files
   - Automatic duplicate date merging (averaging), missing value interpolation, and calendar gap filling
   - Searchable, paginated dataset table + one-click **Load Demo Data** (400 days of clearly labeled **synthetic** traffic)

3. **Interactive Visualizations (`/analytics`)**
   - Historical daily traffic with 7-day rolling mean
   - Weekly traffic comparison (weekday vs weekend seasonality)
   - Monthly traffic trends (monthly total + daily average)
   - Actual vs predicted traffic chart
   - Daily visitor distribution histogram

4. **Machine Learning Forecasting (`/forecast`)**
   - Select between **Linear Regression** (Ridge OLS), **Random Forest Regressor**, and **Gradient Boosting Regressor**
   - Forecast horizons: **7 days** and **30 days**
   - **Time-based causal feature engineering**: `day`, `month`, `day_of_week`, `is_weekend`, `trend_index`, `lag_1`, `lag_7`, `lag_14`, `rolling_avg_7`, `rolling_avg_14`
   - **Zero Data Leakage**: Chronological 80/20 train/test split (no shuffling) and strictly past rolling/lag features
   - Autoregressive multi-step future date generation with 80% RMSE-calibrated prediction intervals

5. **Model Performance & Benchmarking (`/performance`)**
   - Displays **MAE**, **RMSE**, **R² Score**, and **MAPE (%)**
   - Plain-language explanation of evaluation metrics tailored to the active dataset
   - Side-by-side benchmark table comparing all 3 ML models on the identical chronological test split
   - Feature importance chart and test-window residual table

6. **Reports & Export (`/reports`)**
   - Downloadable Forecast CSV report (`7D` or `30D`)
   - Downloadable Full Analytics & Evaluation CSV report
   - Print / Save as PDF view

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── compare/route.ts      # Benchmarks all 3 ML models chronologically
│   │   ├── forecast/route.ts     # Trains selected model & projects 7/30 days
│   │   ├── health/route.ts       # Health check endpoint
│   │   └── sample-data/route.ts  # Serves 400-day synthetic traffic dataset
│   ├── analytics/page.tsx        # Data visualizations page
│   ├── forecast/page.tsx         # ML forecasting studio
│   ├── performance/page.tsx      # Model metrics & comparisons
│   ├── reports/page.tsx          # Downloadable CSV & summary reports
│   ├── upload/page.tsx           # CSV upload, cleaning & data table
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                  # Home analytics dashboard
├── components/
│   ├── charts/TrafficCharts.tsx  # Recharts interactive visualizations
│   ├── AppShell.tsx              # Dark navy sidebar + top bar + mobile drawer
│   ├── DateRangeFilter.tsx
│   ├── EmptyState.tsx
│   ├── KpiCard.tsx
│   ├── ToastContainer.tsx
│   └── TrafficContext.tsx
├── lib/
│   ├── ml/
│   │   ├── decisionTree.ts       # CART regression tree (variance reduction)
│   │   ├── features.ts           # Causal lag/rolling/calendar feature matrix
│   │   ├── forecastEngine.ts     # Chronological split, evaluation & forecasting
│   │   ├── gradientBoosting.ts   # Stochastic Gradient Boosting Regressor
│   │   ├── linearRegression.ts   # Ridge-regularized OLS via Gauss-Jordan
│   │   ├── metrics.ts            # MAE, RMSE, R², MAPE
│   │   └── randomForest.ts       # Bootstrap aggregating Random Forest Regressor
│   ├── csvParser.ts              # CSV validation, deduplication & interpolation
│   ├── reportGenerator.ts        # CSV report builders
│   └── sampleData.ts             # Seeded 400-day synthetic traffic generator
├── ml/
│   ├── predict_service.py        # Optional local FastAPI scikit-learn service
│   ├── requirements.txt          # Python ML dependencies
│   └── train_models.py           # Offline scikit-learn training & benchmarking
├── public/
│   └── sample-traffic.csv        # 400-day synthetic sample CSV
└── types/
    └── traffic.ts                # Shared TypeScript interfaces
```

---

## Local Development

### 1. Install dependencies and run Next.js

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Load Demo Data** (or upload your own CSV on `/upload`).

### 2. Build for production

```bash
npm run build
npm run start
```

### 3. Optional Python ML Training & FastAPI Microservice

If you want to run scikit-learn experiments locally:

```bash
cd ml
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python train_models.py --csv ../public/sample-traffic.csv
```

To optionally route Next.js `/api/forecast` to the local Python FastAPI server:

```bash
uvicorn predict_service:app --host 127.0.0.1 --port 8000
```

Set `ML_SERVICE_URL=http://127.0.0.1:8000` in `.env.local` (leave unset in production on Vercel).

---

## Environment Variables

No environment variables are required for standard Vercel deployment.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `ML_SERVICE_URL` | No | Unset | Optional local FastAPI ML server URL. When unset, Next.js executes the built-in serverless TypeScript ML engine. |

---

## Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository into [Vercel](https://vercel.com/new).
3. Keep the default **Next.js** framework preset (`npm run build`).
4. Do **not** set `ML_SERVICE_URL` in Vercel environment variables.
5. Click **Deploy** — all frontend pages and `/api/*` serverless ML endpoints work immediately.
