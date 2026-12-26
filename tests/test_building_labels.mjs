import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(root, "viewer/building_labels.js"), "utf8");

const context = {};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(src, context);

const { ownBuildingLabel } = context;

const expected = {
  18: "CC",
  132: "OC",
  130: "PF",
  19: "SD",
  20: "R",
  21: "Bx",
  27: "F",
  28: "S",
  22: "EB",
  29: "A",
  24: "B",
  23: "T",
  25: "ST",
  26: "GA",
  30: "FC",
  5: "TL",
  6: "Rx",
};

for (const [id, label] of Object.entries(expected)) {
  assert.equal(ownBuildingLabel(Number(id)), label, `unit_type ${id}`);
}

const aliases = {
  36: "CC",
  134: "OC",
  47: "SD",
  1943: "R",
  46: "Bx",
  43: "F",
  44: "S",
  37: "TL",
  39: "TL",
  41: "TL",
  38: "Rx",
  40: "Rx",
  42: "Rx",
};

for (const [id, label] of Object.entries(aliases)) {
  assert.equal(ownBuildingLabel(Number(id)), label, `alias ${id}`);
}

assert.equal(ownBuildingLabel(45), null, "SCV");
assert.equal(ownBuildingLabel(48), null, "Marine");
assert.equal(ownBuildingLabel(0), null, "unknown");
assert.equal(ownBuildingLabel(undefined), null, "missing type");

console.log("building_labels tests passed");
