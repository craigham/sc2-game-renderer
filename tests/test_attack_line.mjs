import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(root, "viewer/attack_line.js"), "utf8");

const context = {};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(src, context);

const { isUnitAttackAbility, attackTargetTag, enemyUnitByTag } = context;

const NAMES = {
  1: "SMART",
  23: "ATTACK_ATTACK",
  3674: "ATTACK",
  1312: "RESEARCH_ZERGFLYERATTACKLEVEL1",
  16: "MOVE",
  2099: "WIDOWMINEATTACK_WIDOWMINEATTACK",
  2891: "BUNKERATTACK_ATTACKTOWARDS",
};

function abilityName(id) {
  return NAMES[id] || `Ability ${id}`;
}

function order(ability_id, target_unit_tag, target_pos) {
  return { ability_id, target_unit_tag, target_pos: target_pos ?? null, progress: 0 };
}

assert.equal(isUnitAttackAbility("ATTACK_ATTACK"), true);
assert.equal(isUnitAttackAbility("ATTACK"), true);
assert.equal(isUnitAttackAbility("WIDOWMINEATTACK_WIDOWMINEATTACK"), true);
assert.equal(isUnitAttackAbility("BUNKERATTACK_ATTACKTOWARDS"), true);
assert.equal(isUnitAttackAbility("SMART"), false);
assert.equal(isUnitAttackAbility("MOVE"), false);
assert.equal(isUnitAttackAbility("RESEARCH_ZERGFLYERATTACKLEVEL1"), false);
assert.equal(isUnitAttackAbility("BUILDNYDUSCANAL_SUMMONNYDUSCANALATTACKER"), false);

assert.equal(attackTargetTag([order(23, 99)], abilityName), 99);
assert.equal(attackTargetTag([order(3674, 7)], abilityName), 7);
assert.equal(attackTargetTag([order(23, null, [10, 20])], abilityName), null);
assert.equal(attackTargetTag([order(1, 99)], abilityName), null);
assert.equal(attackTargetTag([order(16, 4), order(23, 99)], abilityName), null);
assert.equal(attackTargetTag([], abilityName), null);
assert.equal(attackTargetTag(null, abilityName), null);

const zealot = { tag: 99, x: 12, y: 34 };
const frame = {
  own_units: [{ tag: 99, x: 1, y: 1 }],
  enemy_visible: [zealot],
  enemy_snapshot: [{ tag: 50, x: 3, y: 4 }],
  remembered_enemies: [{ unit: { tag: 70, x: 8, y: 9 }, last_seen_loop: 100 }],
};

assert.equal(enemyUnitByTag(frame, 99), zealot);
assert.equal(enemyUnitByTag(frame, 50).tag, 50);
assert.equal(enemyUnitByTag(frame, 70).x, 8);
assert.equal(enemyUnitByTag(frame, 404), null);
assert.equal(enemyUnitByTag(frame, null), null);

const hiddenActual = { tag: 88, x: 15, y: 16 };
const actualFrame = {
  enemy_visible: [],
  enemy_snapshot: [],
  remembered_enemies: [],
  enemy_actual: [hiddenActual],
};
assert.equal(enemyUnitByTag(actualFrame, 88), hiddenActual);

const stringTagFrame = { enemy_visible: [{ tag: "99", x: 2, y: 3 }], enemy_snapshot: [], remembered_enemies: [] };
assert.equal(enemyUnitByTag(stringTagFrame, 99).x, 2);
