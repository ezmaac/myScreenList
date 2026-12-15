import { test } from "node:test";
import assert from "node:assert/strict";
import { tvStatus, movieStatus, nextAirDate, progressLabel, weeklyEmailDue, addDays } from "./status.ts";

const T = "2026-06-01";
test("tv status", () => {
  assert.equal(tvStatus("In Development", [], T), "Upcoming");
  assert.equal(tvStatus("Running", [{ season: 1, air_date: "2026-05-01" }, { season: 1, air_date: "2026-06-08" }], T), "Airing");
  assert.equal(tvStatus("Running", [{ season: 1, air_date: "2026-01-01" }, { season: 2, air_date: "2026-09-01" }], T), "Renewed");
  assert.equal(tvStatus("Running", [{ season: 1, air_date: "2026-01-01" }, { season: 2, air_date: null }], T), "Renewed");
  assert.equal(tvStatus("Running", [{ season: 1, air_date: "2026-01-01" }], T), "TBD");
  assert.equal(tvStatus("Ended", [{ season: 3, air_date: "2025-01-01" }], T), "Ended");
});
test("movie status + next date", () => {
  assert.equal(movieStatus("2027-01-01", T), "Upcoming");
  assert.equal(movieStatus("2020-01-01", T), "Released");
  assert.equal(nextAirDate([{ season: 1, air_date: "2026-07-01" }, { season: 1, air_date: "2026-06-10" }], T), "2026-06-10");
});
test("progress label", () => {
  assert.equal(progressLabel("tv", 0, "1:1"), null);
  assert.equal(progressLabel("tv", 3, "2:4"), "▶ S2E4");
  assert.equal(progressLabel("tv", 10, null), "✓ Caught up");
  assert.equal(progressLabel("movie", 1, null), "✓ Watched");
});
test("weekly email timing + dates", () => {
  const mon9 = new Date(2026, 11, 14, 9), mon7 = new Date(2026, 11, 14, 7), tue9 = new Date(2026, 11, 15, 9);
  assert.equal(weeklyEmailDue(mon9, ""), true);
  assert.equal(weeklyEmailDue(mon9, "2026-12-14"), false);
  assert.equal(weeklyEmailDue(mon7, ""), false);
  assert.equal(weeklyEmailDue(tue9, ""), false);
  assert.equal(weeklyEmailDue(tue9, "", 2, 9), true);
  assert.equal(weeklyEmailDue(tue9, "", 2, 10), false);
  assert.equal(addDays("2026-12-28", 7), "2027-01-04");
});
