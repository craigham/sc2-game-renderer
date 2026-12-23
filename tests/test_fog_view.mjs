import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(root, "viewer/fog_view.js"), "utf8");

const context = {};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(src, context);

const { framesHaveActualPositions, enemyMarkersForFogMode } = context;

const visible = { tag: 1, x: 10, y: 10 };
const snapshot = { tag: 2, x: 20, y: 20 };
const remembered = { unit: { tag: 3, x: 30, y: 30 }, last_seen_loop: 100 };
const hiddenActual = { tag: 4, x: 40, y: 40 };
const visibleActual = { tag: 1, x: 11, y: 12 };

const fogFrame = {
  enemy_visible: [visible],
  enemy_snapshot: [snapshot],
  remembered_enemies: [remembered],
  enemy_actual: [visibleActual, hiddenActual],
};

assert.equal(framesHaveActualPositions([fogFrame]), true);
assert.equal(framesHaveActualPositions([{ enemy_visible: [], enemy_snapshot: [], remembered_enemies: [] }]), false);
assert.equal(framesHaveActualPositions([]), false);

function markerTuples(markers) {
  return markers.map((m) => [m.category, m.unit.tag, m.unit.x, m.unit.y].join(",")).join("|");
}

const fogOn = enemyMarkersForFogMode(fogFrame, true);
assert.equal(
  markerTuples(fogOn),
  "enemy_visible,1,10,10|enemy_snapshot,2,20,20|remembered,3,30,30"
);

const fogOff = enemyMarkersForFogMode(fogFrame, false);
assert.equal(
  markerTuples(fogOff),
  "enemy_actual,1,11,12|enemy_actual_hidden,4,40,40"
);

// Fog off must use the true positions, not last-known snapshot/remembered ghosts.
assert.equal(
  fogOff.some((m) => m.unit.tag === 2 || m.unit.tag === 3),
  false
);

// Old frame files without enemy_actual stay on the fog view even if asked to disable fog.
const oldFrame = {
  enemy_visible: [visible],
  enemy_snapshot: [snapshot],
  remembered_enemies: [remembered],
};
const fallback = enemyMarkersForFogMode(oldFrame, false);
assert.equal(
  fallback.map((m) => m.category).join(","),
  "enemy_visible,enemy_snapshot,remembered"
);

console.log("fog_view tests passed");
