// Which enemy markers to draw for the fog-of-war toggle. Pure — no DOM.
// Fog on is the bot's view: visible, snapshot, remembered. Fog off is the
// replay's true enemy positions from enemy_actual. Old frame files without
// that field stay on the fog view.

function framesHaveActualPositions(frames) {
  if (!frames || frames.length === 0) return false;
  return frames.some((frame) => Array.isArray(frame.enemy_actual));
}

function enemyMarkersForFogMode(frame, fogEnabled) {
  if (!frame) return [];
  const useActual = !fogEnabled && Array.isArray(frame.enemy_actual);
  if (useActual) {
    const visibleTags = new Set((frame.enemy_visible || []).map((u) => String(u.tag)));
    return frame.enemy_actual.map((unit) => ({
      unit,
      category: visibleTags.has(String(unit.tag)) ? "enemy_actual" : "enemy_actual_hidden",
      ageSeconds: null,
    }));
  }

  const markers = [];
  for (const unit of frame.enemy_visible || []) {
    markers.push({ unit, category: "enemy_visible", ageSeconds: null });
  }
  for (const unit of frame.enemy_snapshot || []) {
    markers.push({ unit, category: "enemy_snapshot", ageSeconds: null });
  }
  for (const remembered of frame.remembered_enemies || []) {
    markers.push({
      unit: remembered.unit,
      category: "remembered",
      ageSeconds: remembered.ageSeconds ?? null,
      last_seen_loop: remembered.last_seen_loop,
    });
  }
  return markers;
}

if (typeof globalThis !== "undefined") {
  globalThis.framesHaveActualPositions = framesHaveActualPositions;
  globalThis.enemyMarkersForFogMode = enemyMarkersForFogMode;
}
