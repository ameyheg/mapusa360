// Cohesive spatial plan of central Mapusa (Gandhi Chowk, Municipal Market, Milagres Church, Maruti Hill, KTC & Maidan).
// Coordinate units: meters. Center (0, 0) = Mahatma Gandhi Statue at Gandhi Chowk.
// -Z = North (Municipal Market courtyard), +Z = South (KTC Bus Stand & Bodgeshwar Maidan)
// +X = East (Comunidade Ghor & Our Lady of Milagres / St. Jerome's Church)
// -X = West (SBI / Sirsat Bldg, Shivaji Statue & Maruti Temple Hill)

export const PLACE_VIEWS = {
  chowk:      { label: "Gandhi Chowk", pos: [14.5, 7.6, 14.5], target: [0, 3.0, -1] },
  gate:       { label: "Municipal Market Gate", pos: [12, 6.2, -1.5], target: [0, 5.4, -20.5] },
  residency:  { label: "Mapusa Residency", pos: [26, 9, 4], target: [18, 5, -18] },
  sbi:        { label: "SBI & Sirsat Bldg", pos: [-11, 7.5, 11], target: [-25, 5.5, -16] },
  vilena:     { label: "Hotel Vilena", pos: [10, 7, 11], target: [26, 5.2, 18] },
  comunidade: { label: "Comunidade Ghor", pos: [34, 8, 9], target: [41, 4.5, -17] },
  spices:     { label: "Block A · Spices & Chillies", pos: [-16, 6.2, -28], target: [-18, 2.2, -45] },
  flowers:    { label: "Block B · Flower Market", pos: [4, 5.8, -28], target: [0, 2.2, -48] },
  chorizo:    { label: "Block C · Chorizo & Provisions", pos: [19, 6.0, -30], target: [18, 2.2, -48] },
  pottery:    { label: "Block D · Pottery & Textiles", pos: [-26, 6.5, -52], target: [-14, 2.2, -68] },
  bakery:     { label: "Pascoal Bakery Corner", pos: [14, 5.2, -55], target: [4, 2.6, -66] },
  xavier:     { label: "Cafe S. F. Xavier", pos: [-12, 5.5, -1.5], target: [-14, 3.2, -16] },
  milagres:   { label: "Milagres Church (St. Jerome’s)", pos: [34, 11.6, 14.5], target: [74, 12.8, -2.5] },
  votive:     { label: "Milagres Oil-Lamp Shrine", pos: [50, 4.5, 7], target: [57, 2.2, 3] },
  maruti:     { label: "Maruti Temple Hill", pos: [-38, 12.2, 15.5], target: [-66, 8.8, -2.5] },
  shivaji:    { label: "Chhatrapati Shivaji Statue", pos: [-38, 6.2, 18], target: [-50, 4.0, 9] },
  ktc:        { label: "KTC Bus Stand", pos: [5.5, 5.8, 49.5], target: [-14, 3.2, 37.5] },
  pilots:     { label: "Taxi & Pilot Stand", pos: [6, 5.2, 21], target: [-10, 2.2, 23] },
  satyaheera: { label: "Satyaheera & Tulsi Corner", pos: [-19, 6.5, 2], target: [-36, 4.2, 18] },
  maidan:     { label: "Bodgeshwar Maidan", pos: [19, 8.8, 38], target: [41, 10.2, 44] }
};

// Real Mapusa Carnival & Shigmo parade corridor:
// From Comunidade Ghor (east) → Market Road past Cafe Xavier & Market Gate → around Gandhi Chowk → west toward Sirsat / Shivaji
export const PARADE_PATH = [
  [54, -2.5],
  [40, -2.0],
  [26, -1.5],
  [16, -2.2],
  [11.5, -6.5],
  [8.5, -11.2],
  [0, -13.2],
  [-8.5, -11.2],
  [-13.0, -4.5],
  [-22, -2.0],
  [-36, -2.0],
  [-48, -2.0]
];

// Pedestrian & resident pathfinding graph
export const WALK_NODES = {
  chowk_n:         [0, -11.2],
  chowk_e:         [11.2, 0],
  chowk_s:         [0, 11.2],
  chowk_w:         [-11.2, 0],
  market_gate:     [0, -21],
  market_spices:   [-17, -38],
  market_flowers:  [0, -39],
  market_chorizo:  [17, -39],
  market_pottery:  [-15, -62],
  bakery:          [8, -62],
  cafe_xavier:     [-12, -13],
  sbi_corner:      [-25, -10.5],
  residency:       [18, -12],
  vilena:          [22, 13],
  comunidade:      [39, -11],
  milagres_gate:   [52, -3.5],
  milagres_steps:  [59, -3.5],
  satyaheera:      [-33, 13],
  shivaji:         [-45, 7],
  maruti_base:     [-52, -3],
  maruti_steps:    [-58, -3],
  maruti_top:      [-64, -3],
  pilot_stand:     [-10, 21],
  ktc_bays:        [-13, 35],
  maidan:          [33, 36]
};

export const WALK_EDGES = [
  ["chowk_n", "chowk_e"], ["chowk_e", "chowk_s"], ["chowk_s", "chowk_w"], ["chowk_w", "chowk_n"],
  ["chowk_n", "market_gate"], ["chowk_n", "cafe_xavier"], ["chowk_n", "residency"],
  ["cafe_xavier", "sbi_corner"], ["cafe_xavier", "market_gate"],
  ["market_gate", "market_spices"], ["market_gate", "market_flowers"], ["market_gate", "market_chorizo"],
  ["market_spices", "market_flowers"], ["market_flowers", "market_chorizo"],
  ["market_spices", "market_pottery"], ["market_flowers", "bakery"], ["market_chorizo", "bakery"],
  ["market_pottery", "bakery"],
  ["residency", "comunidade"], ["chowk_e", "comunidade"], ["chowk_e", "vilena"],
  ["comunidade", "milagres_gate"], ["milagres_gate", "milagres_steps"],
  ["chowk_s", "vilena"], ["chowk_s", "pilot_stand"],
  ["pilot_stand", "ktc_bays"], ["pilot_stand", "satyaheera"],
  ["vilena", "maidan"], ["ktc_bays", "maidan"],
  ["chowk_w", "sbi_corner"], ["chowk_w", "satyaheera"],
  ["sbi_corner", "maruti_base"], ["satyaheera", "shivaji"],
  ["shivaji", "maruti_base"], ["maruti_base", "maruti_steps"], ["maruti_steps", "maruti_top"]
];

// Build adjacency and cache shortest routes
const adj = {};
for (const k of Object.keys(WALK_NODES)) adj[k] = [];
for (const [a, b] of WALK_EDGES) {
  adj[a].push(b);
  adj[b].push(a);
}

const routeCache = new Map();
export function findRoute(start, goal) {
  const key = `${start}:${goal}`;
  if (routeCache.has(key)) return routeCache.get(key);
  if (start === goal || !WALK_NODES[start] || !WALK_NODES[goal]) return [start];
  const dist = { [start]: 0 };
  const prev = {};
  const open = new Set(Object.keys(WALK_NODES));
  while (open.size) {
    let best = null, bd = Infinity;
    for (const n of open) {
      const d = dist[n] ?? Infinity;
      if (d < bd) { bd = d; best = n; }
    }
    if (!best || best === goal) break;
    open.delete(best);
    const [bx, bz] = WALK_NODES[best];
    for (const nb of adj[best]) {
      const [nx, nz] = WALK_NODES[nb];
      const nd = bd + Math.hypot(nx - bx, nz - bz);
      if (nd < (dist[nb] ?? Infinity)) {
        dist[nb] = nd;
        prev[nb] = best;
      }
    }
  }
  const path = [];
  let cur = goal;
  while (cur) {
    path.unshift(cur);
    if (cur === start) break;
    cur = prev[cur];
  }
  routeCache.set(key, path.length ? path : [goal]);
  return routeCache.get(key);
}

// Compute terrain height (flat town core, gently stepped hill for Maruti Temple on the west)
export function groundHeight(x, z) {
  if (x <= -55 && x >= -82 && Math.abs(z + 3) <= 20) {
    const t = Math.min(1, Math.max(0, (-55 - x) / 8));
    return t * 2.2;
  }
  // Gentle distant Bardez hills outside the mapped town edge
  const r = Math.hypot(x, z);
  if (r > 96) {
    const d = Math.min(1, (r - 96) / 68);
    return d * d * (14 + 7 * Math.sin(x * 0.035) * Math.cos(z * 0.032) + 4 * Math.sin((x + z) * 0.05));
  }
  return 0;
}

// Surrounding Mapusa town blocks (Bardez terracotta buildings around the hero landmarks)
export const SURROUND_BUILDINGS = [
  // East Market Road south side
  { x: 42, z: 19, w: 16, d: 11, h: 7.4, color: "#e8d2a9", shutter: "#26554e", roof: true, sign: "BARDEZ PHARMA" },
  { x: 60, z: 22, w: 14, d: 12, h: 6.2, color: "#dfb49b", shutter: "#29435c", roof: true },
  // North-East behind Residency
  { x: 42, z: -26, w: 14, d: 11, h: 7.6, color: "#eed7af", shutter: "#6e322b", roof: true },
  { x: 56, z: -28, w: 13, d: 12, h: 6.8, color: "#d5e0d4", shutter: "#1f4e48", roof: true },
  // West behind SBI / Sirsat
  { x: -42, z: -22, w: 15, d: 11, h: 7.2, color: "#f0d9b8", shutter: "#274e5e", roof: true, sign: "BANK OF INDIA LANE" },
  { x: -48, z: 26, w: 14, d: 11, h: 6.4, color: "#e6c3a1", shutter: "#73362c", roof: true },
  // Behind Municipal Market (north perimeter houses)
  { x: -34, z: -84, w: 16, d: 10, h: 6.2, color: "#e9d4b4", shutter: "#355c50", roof: true },
  { x: -8, z: -86, w: 18, d: 10, h: 7.0, color: "#d8c7b8", shutter: "#2b4257", roof: true },
  { x: 18, z: -84, w: 16, d: 10, h: 6.4, color: "#ebd0b5", shutter: "#6b382e", roof: true },
  // South border near KTC Bus Stand & Alankar row
  { x: -34, z: 54, w: 15, d: 10, h: 7.4, color: "#e8dfc9", shutter: "#224a5e", roof: true, sign: "NAVTARA THALI" },
  { x: -12, z: 57, w: 16, d: 9, h: 6.8, color: "#e0c2a8", shutter: "#5c342e", roof: true, sign: "ALANKAR CORNER" },
  { x: 10, z: 56, w: 15, d: 10, h: 7.2, color: "#d8e2dc", shutter: "#214f49", roof: true, sign: "MAPUSA PHARMACY" },
  // Outer Bardez bungalows for rich skyline depth
  { x: 84, z: -30, w: 13, d: 11, h: 5.8, color: "#f1dfc4", shutter: "#28574c", roof: true },
  { x: 82, z: 34, w: 14, d: 10, h: 6.2, color: "#e2b8a3", shutter: "#2c465e", roof: true },
  { x: -82, z: 28, w: 13, d: 10, h: 5.8, color: "#edd3aa", shutter: "#6d3428", roof: true },
  { x: -78, z: -38, w: 14, d: 10, h: 6.0, color: "#d6dfd4", shutter: "#244d46", roof: true },
  { x: -46, z: -56, w: 14, d: 11, h: 7.0, color: "#e9d7bb", shutter: "#6b3a2e", roof: true },
  { x: 46, z: -56, w: 14, d: 11, h: 6.8, color: "#e3cbb4", shutter: "#254d5c", roof: true }
];
