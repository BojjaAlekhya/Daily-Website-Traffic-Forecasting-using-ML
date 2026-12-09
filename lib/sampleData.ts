import { TrafficDataPoint } from "@/types/traffic";

/**
 * Deterministic seeded pseudo-random number generator (Mulberry32)
 * Ensures the synthetic demo dataset is reproducible across client and server.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates realistic synthetic daily website traffic data.
 * Includes long-term growth trend, weekly seasonality (weekday peaks, weekend dips),
 * monthly/annual seasonality, occasional campaign spikes, and stochastic noise.
 */
export function generateSyntheticTraffic(days = 400): TrafficDataPoint[] {
  const rand = createSeededRandom(20261209);
  const endDate = new Date(Date.UTC(2026, 11, 8)); // 2026-12-08
  const startDate = new Date(endDate.getTime() - (days - 1) * 86400000);

  const dayOfWeekMultipliers: Record<number, number> = {
    0: 0.74, // Sunday
    1: 1.04, // Monday
    2: 1.15, // Tuesday
    3: 1.18, // Wednesday
    4: 1.14, // Thursday
    5: 1.01, // Friday
    6: 0.78, // Saturday
  };

  const monthMultipliers: Record<number, number> = {
    0: 0.95, // Jan
    1: 0.98, // Feb
    2: 1.03, // Mar
    3: 1.05, // Apr
    4: 1.04, // May
    5: 0.99, // Jun
    6: 0.93, // Jul
    7: 0.94, // Aug
    8: 1.06, // Sep
    9: 1.1, // Oct
    10: 1.16, // Nov
    11: 1.12, // Dec
  };

  const points: TrafficDataPoint[] = [];

  for (let i = 0; i < days; i++) {
    const current = new Date(startDate.getTime() + i * 86400000);
    const isoDate = current.toISOString().slice(0, 10);
    const dow = current.getUTCDay();
    const month = current.getUTCMonth();

    // Base traffic with steady organic growth (~2,500 -> ~4,150)
    const trendBase = 2480 + i * 4.15;

    // Gentle sinusoidal wave for mid-quarter cycles
    const cycleWave = 140 * Math.sin((2 * Math.PI * i) / 45);

    // Day-of-week & monthly seasonality
    const seasonal =
      (trendBase + cycleWave) *
      dayOfWeekMultipliers[dow] *
      monthMultipliers[month];

    // Occasional marketing campaign spikes (~2.5% chance)
    const campaignBoost = rand() > 0.975 ? 450 + rand() * 550 : 0;

    // Box-Muller approximate Gaussian noise (~4.5% std dev)
    const u1 = Math.max(1e-7, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const noise = z * (seasonal * 0.045);

    const visitors = Math.max(400, Math.round(seasonal + campaignBoost + noise));
    points.push({ date: isoDate, visitors });
  }

  return points;
}

export function syntheticTrafficToCsv(days = 400): string {
  const rows = generateSyntheticTraffic(days);
  const lines = ["date,visitors", ...rows.map((r) => `${r.date},${r.visitors}`)];
  return lines.join("\n");
}
