// Which enemy a selected own unit is attacking right now. Pure — no DOM.
// The current order is orders[0]. A later queued attack is not drawn until
// it becomes the order the unit is actually executing.

function isUnitAttackAbility(name) {
  if (typeof name !== "string" || name.length === 0) return false;
  // Research, campaign set-pieces, and building toggles contain "ATTACK"
  // and are not a unit shooting a target.
  if (/^(RESEARCH_|SS_|BEHAVIOR_|FLEETBEACON|BUILD)/.test(name)) return false;
  return name === "ATTACK" || name.startsWith("ATTACK") || name.endsWith("ATTACK") || name.includes("_ATTACK");
}

function attackTargetTag(orders, abilityNameFn) {
  if (!orders || orders.length === 0) return null;
  const order = orders[0];
  if (!order || order.target_unit_tag == null) return null;
  const name = abilityNameFn(order.ability_id);
  if (!isUnitAttackAbility(name)) return null;
  return order.target_unit_tag;
}

function enemyUnitByTag(frame, tag) {
  if (!frame || tag == null) return null;
  const key = String(tag);
  const lists = [frame.enemy_visible || [], frame.enemy_snapshot || [], frame.enemy_actual || []];
  for (const list of lists) {
    for (const unit of list) {
      if (String(unit.tag) === key) return unit;
    }
  }
  for (const remembered of frame.remembered_enemies || []) {
    if (remembered.unit && String(remembered.unit.tag) === key) return remembered.unit;
  }
  return null;
}

if (typeof globalThis !== "undefined") {
  globalThis.isUnitAttackAbility = isUnitAttackAbility;
  globalThis.attackTargetTag = attackTargetTag;
  globalThis.enemyUnitByTag = enemyUnitByTag;
}
