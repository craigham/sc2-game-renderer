// Letter marks for our buildings in the viewer. Pure — no DOM.
// Enemy structures and mobile units stay unlabeled.

const OWN_BUILDING_LABELS = {
  18: "CC",
  36: "CC",
  132: "OC",
  134: "OC",
  130: "PF",
  19: "SD",
  47: "SD",
  20: "R",
  1943: "R",
  21: "Bx",
  46: "Bx",
  27: "F",
  43: "F",
  28: "S",
  44: "S",
  22: "EB",
  29: "A",
  24: "B",
  23: "T",
  25: "ST",
  26: "GA",
  30: "FC",
  5: "TL",
  37: "TL",
  39: "TL",
  41: "TL",
  6: "Rx",
  38: "Rx",
  40: "Rx",
  42: "Rx",
};

function ownBuildingLabel(unitType) {
  if (unitType == null) return null;
  return OWN_BUILDING_LABELS[unitType] || null;
}

if (typeof globalThis !== "undefined") {
  globalThis.ownBuildingLabel = ownBuildingLabel;
}
