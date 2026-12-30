import { createMapusaWorld } from "./scene/world.js";
import { createAudioEngine } from "./audio.js";
import { PARADE_PATH } from "./scene/mapusa-data.js";

const $ = id => document.getElementById(id);
const audio = createAudioEngine();
const STORAGE_KEY = "mapusa-alive-memories-v1";

let memories = {};
try { memories = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { memories = {}; }

let world = null;
let toastTimer = null;
let nearbyResident = null;
let atlasOpen = false;
let latestResidents = [];

const MODE_NAMES = {
  everyday: "Everyday",
  friday: "Friday Market",
  milagres: "Milagres Feast",
  zatra: "Bodgeshwar Zatra",
  carnival: "Carnival",
  shigmo: "Shigmo",
  narkasur: "Narkasur",
  lanterns: "Akash Kandeel",
  christmas: "Christmas"
};

function toast(msg) {
  clearTimeout(toastTimer);
  const el = $("toast");
  el.textContent = msg;
  el.hidden = false;
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

function fmtHour(h) {
  const hh = ((Math.floor(h) % 24) + 24) % 24;
  const mm = Math.floor((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function saveMemories() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memories)); } catch {}
}

function enterStudio(initialTab = "tours") {
  $("hero-overlay").hidden = true;
  $("experience").classList.add("studio-open");
  $("control-column").hidden = false;
  $("story-bar").hidden = false;
  $("scene-toolbar").hidden = false;
  $("scene-badge").hidden = false;
  $("hud-top-right").hidden = false;
  selectTab(initialTab);
  window.dispatchEvent(new Event("resize"));
}

function selectTab(name) {
  document.querySelectorAll("[role='tab']").forEach(btn => {
    btn.setAttribute("aria-selected", String(btn.dataset.tab === name));
  });
  ["tours", "festivals", "places", "people"].forEach(t => {
    $(`panel-${t}`).hidden = t !== name;
  });
}

function showStory(group, key, floatIdx = 1) {
  const stories = window.MapusaStories;
  const entry = stories?.[group]?.[key];
  if (!entry) return;
  $("story-title").textContent = entry.title;
  $("story-text").textContent = entry.text;
  $("story-hint").hidden = !entry.hint;
  $("story-hint").textContent = entry.hint || "";

  const parade = group === "festival" ? stories.floats?.[key] : null;
  $("float-picker").hidden = !parade;
  if (parade) {
    const n = ((floatIdx - 1) % parade.length + parade.length) % parade.length + 1;
    $("float-label").textContent = `Float ${n}/${parade.length}: ${parade[n - 1]}`;
  }
}

function setActivePress(selector, attr, val) {
  document.querySelectorAll(selector).forEach(el => {
    el.setAttribute("aria-pressed", String(el.dataset[attr] === val));
  });
}

function greetResident(r) {
  if (!r) return;
  memories[r.id] = (memories[r.id] || 0) + 1;
  saveMemories();
  const count = memories[r.id];
  const isFest = world && world.state.festival !== "everyday";
  const prefix = count === 1
    ? "Nice meeting you! "
    : `Welcome back — visit #${count}! `;
  $("dialogue-speaker").textContent = r.name;
  $("dialogue-meta").textContent = r.role;
  $("dialogue-text").textContent = prefix + (isFest ? r.festLine : r.line);
  $("dialogue-card").hidden = false;
  renderResidents();
}

function renderResidents() {
  const all = window.MapusaResidents || [];
  const list = $("resident-list");
  list.innerHTML = "";
  const preview = $("locals-preview-grid");
  preview.innerHTML = "";
  let totalMet = 0;

  all.forEach(r => {
    const met = memories[r.id] || 0;
    if (met > 0) totalMet++;
    const initials = r.name.split(" ").map(s => s[0]).slice(0, 2).join("");

    const row = document.createElement("button");
    row.type = "button";
    row.className = "resident-row";
    row.dataset.resident = r.id;
    row.setAttribute("aria-pressed", String(world?.state.followResident === r.id));
    row.innerHTML = `
      <span class="res-dot" style="background:${r.color}">${initials}</span>
      <span class="res-meta"><strong>${r.name}</strong><small>${r.role}</small></span>
      ${met ? `<span class="res-mem">Met ×${met}</span>` : ""}
    `;
    row.onclick = () => {
      if (!world) return;
      enterStudio("people");
      world.followResident(r.id);
      $("scene-label").textContent = r.name;
      greetResident(r);
      $("viewport").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    list.appendChild(row);

    const card = document.createElement("button");
    card.type = "button";
    card.className = "local-card";
    card.innerHTML = `
      <span class="res-dot" style="background:${r.color}">${initials}</span>
      <span class="res-meta"><strong>${r.name}</strong><small>${r.role}</small></span>
    `;
    card.onclick = row.onclick;
    preview.appendChild(card);
  });

  $("people-memory-status").textContent = totalMet
    ? `You have met ${totalMet} of ${all.length} locals · Saved locally`
    : "Memories stay on this device";
}

function drawAtlas(resList) {
  if (!atlasOpen) return;
  const c = $("atlas-canvas");
  const ctx = c.getContext("2d");
  const w = c.width, h = c.height;
  const toX = x => ((x + 82) / 168) * w;
  const toY = z => ((z + 82) / 145) * h;

  ctx.fillStyle = "#101a22";
  ctx.fillRect(0, 0, w, h);

  // Market & town footprint
  ctx.fillStyle = "#1f2e3a";
  ctx.fillRect(toX(-32), toY(-72), (64 / 168) * w, (52 / 145) * h);
  ctx.fillStyle = "#2d3c47";
  ctx.fillRect(toX(-68), toY(-9), (138 / 168) * w, (13 / 145) * h);
  ctx.fillRect(toX(-6.5), toY(-20), (13 / 168) * w, (65 / 145) * h);

  // Parade Route in gold
  ctx.strokeStyle = "#f0b963";
  ctx.lineWidth = 2.4;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  PARADE_PATH.forEach(([x, z], i) => {
    if (i === 0) ctx.moveTo(toX(x), toY(z));
    else ctx.lineTo(toX(x), toY(z));
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Gandhi Chowk
  ctx.fillStyle = "#c85f3e";
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), 6, 0, Math.PI * 2);
  ctx.fill();

  // Landmark Labels
  ctx.fillStyle = "#d9e2e8";
  ctx.font = "600 9px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Market (1960)", toX(0), toY(-45));
  ctx.fillText("Gandhi Chowk", toX(0), toY(15));
  ctx.fillText("Milagres", toX(68), toY(-10));
  ctx.fillText("Maruti Hill", toX(-64), toY(-12));
  ctx.fillText("KTC", toX(-14), toY(42));
  ctx.fillText("Maidan", toX(36), toY(44));

  // Live resident dots
  resList.forEach(r => {
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(toX(r.x), toY(r.z), world?.state.followResident === r.id ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });
}

$("atlas-canvas").addEventListener("click", e => {
  if (!latestResidents.length || !world) return;
  const rect = e.target.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * e.target.width;
  const sy = ((e.clientY - rect.top) / rect.height) * e.target.height;
  const toX = x => ((x + 82) / 168) * e.target.width;
  const toY = z => ((z + 82) / 145) * e.target.height;
  let best = null, bd = 14;
  for (const r of latestResidents) {
    const d = Math.hypot(toX(r.x) - sx, toY(r.z) - sy);
    if (d < bd) { bd = d; best = r; }
  }
  if (best) {
    world.followResident(best.id);
    const full = (window.MapusaResidents || []).find(p => p.id === best.id);
    if (full) greetResident(full);
    $("scene-label").textContent = best.name;
  }
});

async function applyFestival(mode, floatIdx = 1) {
  if (!world) return;
  enterStudio("festivals");
  await world.setFestival(mode, floatIdx);
  audio.setMode(mode);
  if (mode === "milagres") audio.playBell();
  setActivePress("[data-festival]", "festival", mode);
  $("hud-mode").textContent = MODE_NAMES[mode] || mode;
  $("scene-label").textContent = MODE_NAMES[mode] || mode;
  $("hour-slider").value = world.state.hour.toFixed(2);
  $("hour-output").textContent = fmtHour(world.state.hour);
  $("btn-road-close").setAttribute("aria-pressed", String(world.state.roadClosed));
  showStory("festival", mode, floatIdx);
}

function applyTour(tour) {
  if (!world) return;
  enterStudio("tours");
  world.setTour(tour);
  setActivePress("[data-tour]", "tour", tour);
  $("scooter-hud").hidden = tour !== "ride";
  $("walk-hud").hidden = tour !== "wander";
  $("meet-btn").hidden = true;
  $("scene-label").textContent = window.MapusaStories.tour[tour]?.title || tour;
  showStory("tour", tour);
  if (tour === "ride") toast("Use W/A/S/D or arrow keys to ride. Press H to honk!");
}

function applyPlace(key) {
  if (!world) return;
  enterStudio("places");
  world.setPlace(key);
  setActivePress("[data-place]", "place", key);
  $("scooter-hud").hidden = true;
  $("walk-hud").hidden = true;
  showStory("place", key);
}

async function init() {
  renderResidents();
  const canvas = $("gl-canvas");
  try {
    world = await createMapusaWorld(canvas, {
      onLabel: lbl => { $("scene-label").textContent = lbl; },
      onHorn: () => { audio.playHorn(); toast("Honk! Pon-pon! (Poder horn)"); },
      onScooterHud: kmh => { $("scooter-kmh").textContent = String(kmh); },
      onNearby: info => {
        nearbyResident = info;
        const show = Boolean(info) && (world.state.tour === "wander" || world.state.tour === "ride");
        $("meet-btn").hidden = !show;
        if (info) {
          $("meet-avatar").textContent = info.name.split(" ").map(s => s[0]).slice(0, 2).join("");
          $("meet-avatar").style.background = info.color;
          $("meet-name").textContent = `Say hello to ${info.name}`;
          $("meet-role").textContent = info.role;
        }
      },
      onTick: (hour, resList) => {
        latestResidents = resList;
        $("hud-clock").textContent = fmtHour(hour);
        if (Math.abs(Number($("hour-slider").value) - hour) > 0.25 && document.activeElement !== $("hour-slider")) {
          $("hour-slider").value = hour.toFixed(2);
          $("hour-output").textContent = fmtHour(hour);
        }
        drawAtlas(resList);
      }
    });
    window.MapusaWorld = world;
    $("loading-banner").hidden = true;
    showStory("tour", "drone");
    applyHashParams();
  } catch (err) {
    console.error(err);
    $("loading-banner").hidden = true;
    $("scene-error").hidden = false;
    $("scene-error-msg").textContent = err.message || "Could not create WebGL context.";
  }
}

function applyHashParams() {
  const hash = location.hash.slice(1);
  if (!hash) return;
  const p = new URLSearchParams(hash);
  if (p.get("festival")) applyFestival(p.get("festival"), Number(p.get("float") || 1));
  else if (p.get("place")) applyPlace(p.get("place"));
  else if (p.get("tour")) applyTour(p.get("tour"));
  if (p.get("hour") && world) {
    world.state.hour = Number(p.get("hour"));
    $("hour-slider").value = world.state.hour;
    $("hour-output").textContent = fmtHour(world.state.hour);
  }
  if (p.get("rain") === "1" && world) {
    world.state.rain = true;
    $("btn-rain").setAttribute("aria-pressed", "true");
    audio.setRain(true);
  }
}

// Event bindings
$("start-explore").onclick = () => {
  enterStudio("tours");
  audio.toggle(true).then(on => {
    $("btn-sound").setAttribute("aria-pressed", String(on));
    $("btn-sound").textContent = on ? "Sound on" : "Sound off";
  });
};
$("btn-enter-top").onclick = () => enterStudio("tours");
$("start-locals").onclick = () => enterStudio("people");
$("btn-quick-friday").onclick = () => applyFestival("friday");
$("brand-home").onclick = e => { e.preventDefault(); location.hash = ""; location.reload(); };

document.querySelectorAll("[role='tab']").forEach(btn => {
  btn.onclick = () => selectTab(btn.dataset.tab);
});
document.querySelectorAll("[data-tour]").forEach(btn => {
  btn.onclick = () => applyTour(btn.dataset.tour);
});
document.querySelectorAll("[data-festival]").forEach(btn => {
  btn.onclick = () => applyFestival(btn.dataset.festival, 1);
});
document.querySelectorAll("[data-place]").forEach(btn => {
  btn.onclick = () => applyPlace(btn.dataset.place);
});
document.querySelectorAll("[data-jump-festival]").forEach(btn => {
  btn.onclick = () => {
    applyFestival(btn.dataset.jumpFestival, 1);
    $("viewport").scrollIntoView({ behavior: "smooth", block: "start" });
  };
});
document.querySelectorAll("[data-jump-place]").forEach(btn => {
  btn.onclick = () => {
    applyPlace(btn.dataset.jumpPlace);
    $("viewport").scrollIntoView({ behavior: "smooth", block: "start" });
  };
});

$("btn-moment-day").onclick = () => applyFestival("everyday");
$("btn-moment-shigmo").onclick = () => applyFestival("shigmo", 1);

$("float-prev").onclick = () => {
  if (!world) return;
  const list = window.MapusaStories.floats[world.state.festival];
  if (!list) return;
  const next = ((world.state.floatIndex - 2 + list.length) % list.length) + 1;
  world.focusFloat(next);
  showStory("festival", world.state.festival, next);
};
$("float-next").onclick = () => {
  if (!world) return;
  const list = window.MapusaStories.floats[world.state.festival];
  if (!list) return;
  const next = (world.state.floatIndex % list.length) + 1;
  world.focusFloat(next);
  showStory("festival", world.state.festival, next);
};

$("meet-btn").onclick = () => greetResident(nearbyResident);
$("dialogue-close").onclick = () => { $("dialogue-card").hidden = true; };

$("hour-slider").oninput = e => {
  if (!world) return;
  world.state.hour = Number(e.target.value);
  $("hour-output").textContent = fmtHour(world.state.hour);
  $("hud-clock").textContent = fmtHour(world.state.hour);
};
$("btn-rain").onclick = () => {
  if (!world) return;
  world.state.rain = !world.state.rain;
  $("btn-rain").setAttribute("aria-pressed", String(world.state.rain));
  audio.setRain(world.state.rain);
  toast(world.state.rain ? "Monsoon showers on — locals opening umbrellas" : "Skies cleared over Bardez");
};
$("btn-road-close").onclick = () => {
  if (!world) return;
  world.state.roadClosed = !world.state.roadClosed;
  $("btn-road-close").setAttribute("aria-pressed", String(world.state.roadClosed));
};
$("select-paint").onchange = e => world?.setArchPaint(e.target.value);
$("select-quality").onchange = e => world?.setQuality(e.target.value);
$("traffic-slider").oninput = e => {
  const v = Number(e.target.value);
  $("traffic-output").textContent = `${v}%`;
  if (world) world.state.traffic = v / 100;
};
$("music-slider").oninput = e => audio.setVolume("music", e.target.value);
$("ambience-slider").oninput = e => audio.setVolume("ambience", e.target.value);

$("btn-sound").onclick = async () => {
  const on = await audio.toggle(!audio.enabled);
  $("btn-sound").setAttribute("aria-pressed", String(on));
  $("btn-sound").textContent = on ? "Sound on" : "Sound off";
  if (on && world) { audio.setMode(world.state.festival); audio.setRain(world.state.rain); }
};
$("btn-motion").onclick = () => {
  if (!world) return;
  world.state.moving = !world.state.moving;
  $("btn-motion").setAttribute("aria-pressed", String(world.state.moving));
  $("btn-motion").textContent = world.state.moving ? "Pause motion" : "Resume motion";
};
$("btn-horn").onclick = () => { audio.playHorn(); toast("Pon-pon! Morning poder horn"); };
$("btn-snapshot").onclick = () => {
  if (!world) return;
  const a = document.createElement("a");
  a.href = world.snapshot();
  a.download = `mapusa-alive-${world.state.festival}.png`;
  a.click();
  toast("Saved PNG snapshot of current view");
};
$("btn-share").onclick = () => {
  if (!world) return;
  const p = new URLSearchParams({
    festival: world.state.festival,
    hour: world.state.hour.toFixed(1),
    rain: world.state.rain ? "1" : "0"
  });
  const url = `${location.origin}${location.pathname}#${p.toString()}`;
  location.hash = p.toString();
  navigator.clipboard?.writeText(url).then(() => toast("Shareable view link copied!")).catch(() => toast("View URL updated in address bar"));
};
$("btn-fullscreen").onclick = () => {
  const el = $("viewport");
  if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.();
};
$("btn-atlas-toggle").onclick = () => {
  atlasOpen = !atlasOpen;
  $("atlas-wrap").hidden = !atlasOpen;
  $("btn-atlas-toggle").setAttribute("aria-pressed", String(atlasOpen));
  if (atlasOpen && world) drawAtlas(world.getResidentsSnapshot());
};
$("btn-atlas-close").onclick = () => {
  atlasOpen = false;
  $("atlas-wrap").hidden = true;
  $("btn-atlas-toggle").setAttribute("aria-pressed", "false");
};
$("btn-reset-memories").onclick = () => {
  memories = {};
  saveMemories();
  renderResidents();
  toast("Local resident memories cleared");
};
$("btn-sources").onclick = () => $("sources-dialog").showModal();
$("sources-close").onclick = () => $("sources-dialog").close();

init();
