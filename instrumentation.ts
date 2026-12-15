// Runs once when the server starts: kicks off the hourly daily-refresh / weekly-email check (lib/jobs.ts).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") (await import("./lib/jobs")).startScheduler();
}
