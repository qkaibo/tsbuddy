/**
 * fusion-001 arrow audit — run after every archify deliver.
 * Fails on: degenerate arrow tips, or tip direction that contradicts expected from→to semantics.
 *
 * Usage:
 *   node docs/assets/fusion-001-arrow-audit.mjs
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const spec = path.join(root, "docs/assets/fusion-001-four-systems-archify.json");
const archify = path.join(root, ".cursor/skills/archify/bin/archify.mjs");

/** Expected tip direction for the final segment (into the `to` node). Key = `${from}->${to}`. */
const EXPECTED = {
  "portal->multica": "DOWN",
  "portal->expert": "DOWN",
  "multica->daemon": "DOWN",
  "daemon->multica": "RIGHT",
  "expert->kb": "DOWN",
  "kb->expert": "LEFT",
  "multica->expert": "RIGHT",
  "multica->tasklist": "RIGHT",
  "ide->expert": "UP",
  "expert->ide": "LEFT",
  "daemon->ide": "UP",
  "skillhub->ide": "LEFT",
  "rulepack->ide": "LEFT",
};

function tipOf(points) {
  const prev = points[points.length - 2];
  const last = points[points.length - 1];
  const dx = last[0] - prev[0];
  const dy = last[1] - prev[1];
  if (Math.hypot(dx, dy) < 1) return "DEGENERATE";
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "RIGHT" : "LEFT";
  return dy > 0 ? "DOWN" : "UP";
}

const raw = execFileSync(
  process.execPath,
  [archify, "validate", "architecture", spec, "--layout-json", "--json"],
  { encoding: "buffer" },
).toString("utf8");

const parsed = JSON.parse(raw);
const connections = parsed.layout?.connections || parsed.connections;
if (!connections?.length) {
  console.error("FAIL: no connections in layout dump");
  process.exit(1);
}

const errors = [];
const seen = new Set();

console.log("fusion-001 arrow audit");
for (const c of connections) {
  const key = `${c.from}->${c.to}`;
  seen.add(key);
  const want = EXPECTED[key];
  const tip = tipOf(c.points);
  const ok = want && tip === want;
  console.log(`  [${ok ? "OK" : "BAD"}] ${key} "${c.label}" tip=${tip}${want ? ` (want ${want})` : " (unexpected edge)"}`);
  if (!want) {
    errors.push(`[unexpected] ${key} "${c.label}" — add to EXPECTED or remove from spec`);
  } else if (tip === "DEGENERATE") {
    errors.push(`[degenerate] ${key} "${c.label}" — via ends on node edge; pull via back so tip has clear direction`);
  } else if (tip !== want) {
    errors.push(`[direction] ${key} "${c.label}" tip=${tip}, want=${want}`);
  }
}

for (const key of Object.keys(EXPECTED)) {
  if (!seen.has(key)) errors.push(`[missing] ${key}`);
}

if (errors.length) {
  console.error("\nFAIL:");
  for (const e of errors) console.error(" -", e);
  process.exit(1);
}

console.log("\nPASS: all tips non-degenerate and match expected directions");
