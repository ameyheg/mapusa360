import * as THREE from "../assets/three.js";
import { OrbitControls } from "../assets/orbit.js";
import { createTextures } from "./textures.js";
import { createSkyAndEnv } from "./sky.js";
import { createSculptureLibrary } from "./sculptures.js";
import { createArt } from "./margao-art.js";
import { PLACE_VIEWS, groundHeight } from "./mapusa-data.js";
import { buildMapusaCity } from "./buildings.js";
import { createVehicles } from "./vehicles.js";
import { createPeopleManager } from "./people.js";
import { createFestivals } from "./festivals.js";

export async function createMapusaWorld(canvas, callbacks = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#d4e1e6", 0.0038);

  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.25, 560);
  camera.position.set(19, 10.5, 22);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minDistance = 3.5;
  controls.maxDistance = 160;
  controls.target.set(0, 3.2, -5);

  // Atmospheric Sky Dome + live PMREM Environment Cubemap (glass, bronze, brass, cars reflect real sky!)
  const sky = createSkyAndEnv(THREE, scene, renderer);

  // Margao360-inspired 3-point lighting rig (Sun Key + Sky/Ground Hemisphere Fill + Silhouette Rim)
  const hemi = new THREE.HemisphereLight("#d8ecff", "#8a7059", 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight("#fff1d4", 2.35);
  sun.position.set(52, 68, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 230;
  const sc = 92;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.045;
  sun.shadow.radius = 2.2;
  scene.add(sun);

  const rim = new THREE.DirectionalLight("#9ec5ff", 0.55);
  rim.position.set(-60, 42, -50);
  rim.castShadow = false;
  scene.add(rim);

  // Fetch CC0 MakeHuman HM08 head asset required by Margao360's real createArt()
  const headRes = await fetch("assets/head-asset.txt");
  if (!headRes.ok) throw new Error("Could not load assets/head-asset.txt");
  const headAssetText = await headRes.text();
  const art = createArt(THREE, headAssetText);

  const tex = createTextures(THREE);
  const sculptureLib = createSculptureLibrary(THREE);
  const city = buildMapusaCity(THREE, tex);
  scene.add(city.root);

  const vehicles = createVehicles(THREE, scene, art);
  const people = createPeopleManager(THREE, scene, tex, art);
  const festivals = createFestivals(THREE, scene, sculptureLib, art, tex);

  // Crisp falling vertical monsoon rain streaks (LineSegments)
  const rainCount = 900;
  const rainVerts = new Float32Array(rainCount * 6);
  const rainSeeds = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 135;
    const y = Math.random() * 44;
    const z = (Math.random() - 0.5) * 115;
    rainSeeds[i * 3] = x;
    rainSeeds[i * 3 + 1] = y;
    rainSeeds[i * 3 + 2] = z;
    rainVerts[i * 6] = x;
    rainVerts[i * 6 + 1] = y;
    rainVerts[i * 6 + 2] = z;
    rainVerts[i * 6 + 3] = x + 0.14;
    rainVerts[i * 6 + 4] = y - 1.35;
    rainVerts[i * 6 + 5] = z;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainVerts, 3));
  const rainPts = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: "#d8ebff", transparent: true, opacity: 0.42 })
  );
  rainPts.visible = false;
  scene.add(rainPts);

  const state = {
    hour: 15.5,
    rain: false,
    roadClosed: false,
    traffic: 1.0,
    moving: true,
    tour: "drone",
    festival: "everyday",
    floatIndex: 1,
    followResident: null
  };

  let simTime = 0;
  let lastT = performance.now();
  let nightFactor = 0;
  const keys = new Set();
  let camGoal = null;
  const walkPos = new THREE.Vector3(0, 1.72, 16);
  let walkYaw = Math.PI;
  let walkPitch = 0;
  let draggingLook = false;
  let lastPtr = [0, 0];

  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 800;
    const h = parent.clientHeight || 500;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  window.addEventListener("keydown", e => {
    if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    keys.add(e.code);
    if (e.code === "KeyH" && callbacks.onHorn) callbacks.onHorn();
  });
  window.addEventListener("keyup", e => keys.delete(e.code));
  canvas.addEventListener("pointerdown", e => {
    if (state.tour === "wander") {
      draggingLook = true;
      lastPtr = [e.clientX, e.clientY];
    } else {
      camGoal = null;
    }
  });
  window.addEventListener("pointermove", e => {
    if (!draggingLook || state.tour !== "wander") return;
    walkYaw -= (e.clientX - lastPtr[0]) * 0.005;
    walkPitch = Math.max(-0.55, Math.min(0.45, walkPitch - (e.clientY - lastPtr[1]) * 0.004));
    lastPtr = [e.clientX, e.clientY];
  });
  window.addEventListener("pointerup", () => { draggingLook = false; });

  function updateSky() {
    const h = ((state.hour % 24) + 24) % 24;
    const ang = ((h - 6) / 12.5) * Math.PI;
    sun.position.set(Math.cos(ang) * 76, Math.max(10, Math.sin(ang) * 78), 38);

    const atm = sky.update(h, state.rain, simTime, sun.position);
    nightFactor = atm.night;
    sky.dome.position.copy(camera.position);

    // Sync atmospheric fog seamlessly with sky horizon
    scene.fog.color.copy(atm.horizonColor);
    scene.fog.density = state.rain ? 0.0085 : (0.0034 + atm.night * 0.0018 + atm.gold * 0.0008);

    // Key sun / moon light
    if (atm.night > 0.65) {
      sun.color.set("#b2caf0");
      sun.intensity = state.rain ? 0.36 : 0.62;
    } else {
      sun.color.set(atm.gold > 0.35 ? "#ffae6d" : "#fff1d4");
      sun.intensity = (state.rain ? 0.72 : 2.45) * (0.25 + atm.day * 0.75);
    }

    // Hemisphere ambient sky/ground bounce (prevents muddy dark shadows at night & dusk!)
    hemi.color.set(state.rain ? "#b8c7d4" : "#d8ecff").lerp(new THREE.Color("#6f90c2"), atm.night);
    hemi.groundColor.set("#8a7059").lerp(new THREE.Color("#3b2d24"), atm.night);
    hemi.intensity = state.rain ? 0.76 : (0.62 + atm.day * 0.42);

    // Silhouette Rim Light (pops sculptures, roofs & domes cleanly from dusk sky!)
    rim.color.set(atm.night > 0.4 ? "#8dbaff" : "#cfe6ff");
    rim.intensity = atm.night > 0.4 ? 0.85 : (0.45 + atm.gold * 0.35);

    renderer.toneMappingExposure = 0.98 + atm.day * 0.12 + atm.night * 0.14;

    // Wet monsoon asphalt & courtyard sheen + puddle toggle
    const wet = state.rain ? 1 : 0;
    if (city.asphaltMat) {
      city.asphaltMat.roughness = THREE.MathUtils.lerp(0.88, 0.24, wet);
      city.asphaltMat.metalness = THREE.MathUtils.lerp(0.02, 0.22, wet);
    }
    if (city.paveMat) {
      city.paveMat.roughness = THREE.MathUtils.lerp(0.84, 0.34, wet);
      city.paveMat.metalness = THREE.MathUtils.lerp(0.02, 0.14, wet);
    }
    if (city.sidewalkMat) {
      city.sidewalkMat.roughness = THREE.MathUtils.lerp(0.84, 0.4, wet);
    }
    if (city.puddles) city.puddles.visible = state.rain;
  }

  function applyCameraImmediate(pos, target) {
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(target[0], target[1], target[2]);
    camGoal = null;
    controls.update();
  }

  function tweenCamera(pos, target, instant = false) {
    if (instant) {
      applyCameraImmediate(pos, target);
      return;
    }
    camGoal = {
      pos: new THREE.Vector3(...pos),
      target: new THREE.Vector3(...target)
    };
  }

  function setPlace(placeKey, instant = false) {
    const p = PLACE_VIEWS[placeKey];
    if (!p) return;
    state.followResident = null;
    state.tour = "free";
    vehicles.playerScooter.visible = false;
    controls.enabled = true;
    tweenCamera(p.pos, p.target, instant);
    if (callbacks.onLabel) callbacks.onLabel(p.label);
  }

  function setTour(tour) {
    state.tour = tour;
    state.followResident = null;
    camGoal = null;
    vehicles.playerScooter.visible = tour === "ride";
    controls.enabled = tour === "free" || tour === "drone";
    if (tour === "ride") {
      vehicles.resetPlayerScooter();
    } else if (tour === "wander") {
      walkPos.set(0, 1.72, -13);
      walkYaw = Math.PI;
      walkPitch = 0;
    } else if (tour === "day") {
      state.hour = 7.6;
    }
    if (callbacks.onTourChange) callbacks.onTourChange(tour);
  }

  async function setFestival(mode, floatIdx = 1, instant = false) {
    state.festival = mode;
    state.floatIndex = floatIdx;
    await festivals.setMode(mode);
    const closed = ["carnival", "shigmo", "narkasur", "milagres"].includes(mode);
    state.roadClosed = closed;
    if (["shigmo", "lanterns", "christmas", "zatra"].includes(mode) && state.hour > 6.5 && state.hour < 18) {
      state.hour = 19.6;
    } else if (mode === "narkasur" && state.hour > 6 && state.hour < 21) {
      state.hour = 22.8;
    } else if (["everyday", "friday", "carnival"].includes(mode) && (state.hour < 6.5 || state.hour > 18.5)) {
      state.hour = 15.5;
    }
    if (["carnival", "shigmo", "narkasur"].includes(mode)) {
      festivals.update(0, simTime, false);
      focusFloat(floatIdx, instant);
    }
  }

  function focusFloat(idx, instant = false) {
    state.floatIndex = idx;
    const pose = festivals.getFloatPose(state.festival, idx);
    if (pose) {
      state.tour = "free";
      controls.enabled = true;
      vehicles.playerScooter.visible = false;
      tweenCamera(pose.pos, pose.target, instant);
    }
  }

  function setQuality(level) {
    const q = Number(level);
    renderer.setPixelRatio(q === 0 ? 0.85 : q === 1 ? 1.0 : q === 2 ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2.0));
    renderer.shadowMap.enabled = q >= 1;
    sun.castShadow = q >= 1;
    resize();
  }

  // Keep followResident camera crisp & NEVER obstructed by Market Gate piers
  function computeResidentPose(res) {
    const p = res.group.position;
    const yaw = res.group.rotation.y || 0;
    let cx = p.x + Math.sin(yaw + 0.55) * 4.4;
    let cz = p.z + Math.cos(yaw + 0.55) * 4.4;
    // Avoid Market Gate piers along z = -20
    if (cz > -23.0 && cz < -17.0 && Math.abs(cx) < 10.5) {
      cz = p.z < -20 ? -25.0 : -14.2;
      cx = p.x + 2.8;
    }
    return {
      pos: [cx, p.y + 2.25, cz],
      target: [p.x, p.y + 1.28, p.z]
    };
  }

  function followResident(id, instant = false) {
    state.followResident = id;
    state.tour = "free";
    vehicles.playerScooter.visible = false;
    controls.enabled = true;
    if (instant) {
      const res = people.getById(id);
      if (res) {
        const pose = computeResidentPose(res);
        applyCameraImmediate(pose.pos, pose.target);
      }
    }
  }

  function snapshot() {
    renderer.render(scene, camera);
    return canvas.toDataURL("image/png");
  }

  const scooterTourPts = [
    new THREE.Vector3(-42, 2.3, -1.5),
    new THREE.Vector3(-12, 2.4, -10.8),
    new THREE.Vector3(12, 2.4, -2.5),
    new THREE.Vector3(46, 2.5, -2.5),
    new THREE.Vector3(14, 2.5, 4.5),
    new THREE.Vector3(0, 2.5, 18),
    new THREE.Vector3(-14, 2.6, 26),
    new THREE.Vector3(-22, 2.4, 2.0)
  ];
  const scooterCurve = new THREE.CatmullRomCurve3(scooterTourPts, true, "centripetal");
  const walkTourPts = [
    new THREE.Vector3(0, 1.85, -14),
    new THREE.Vector3(0, 1.85, -26),
    new THREE.Vector3(-12, 1.85, -39),
    new THREE.Vector3(0, 1.85, -52),
    new THREE.Vector3(12, 1.85, -39),
    new THREE.Vector3(0, 1.85, -20),
    new THREE.Vector3(24, 1.85, -5),
    new THREE.Vector3(54, 2.0, -2.5)
  ];
  const walkCurve = new THREE.CatmullRomCurve3(walkTourPts, true, "centripetal");

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (state.moving) simTime += dt;

    updateSky();
    city.update(simTime, nightFactor, state.rain);
    city.ringBells(simTime, state.festival === "milagres" || state.festival === "christmas");
    vehicles.updateLights(state.hour, state.rain);
    vehicles.updateTraffic(state.moving ? dt : 0, state.traffic, state.roadClosed);
    people.update(state.moving ? dt : 0, simTime, state.rain, state.followResident);
    festivals.update(dt, simTime, state.moving);

    rainPts.visible = state.rain;
    if (state.rain && state.moving) {
      const rp = rainPts.geometry.attributes.position;
      for (let i = 0; i < rainCount; i++) {
        let y = rainSeeds[i * 3 + 1] - dt * 32;
        if (y < 0) y = 40 + Math.random() * 6;
        rainSeeds[i * 3 + 1] = y;
        const x = rainSeeds[i * 3];
        const z = rainSeeds[i * 3 + 2];
        rp.setXYZ(i * 2, x, y, z);
        rp.setXYZ(i * 2 + 1, x + 0.14, y - 1.35, z);
      }
      rp.needsUpdate = true;
    }

    if (state.tour === "drone") {
      const a = simTime * 0.14 + 0.58;
      const r = 34 + Math.sin(simTime * 0.25) * 6;
      camera.position.set(Math.sin(a) * r, 13.5 + Math.sin(simTime * 0.35) * 3.5, Math.cos(a) * r - 4);
      controls.target.set(Math.sin(a * 0.5) * 6, 3.6, -12);
      controls.update();
    } else if (state.tour === "scooter") {
      const t = (simTime * 0.045) % 1;
      const p = scooterCurve.getPointAt(t);
      const look = scooterCurve.getPointAt((t + 0.04) % 1);
      camera.position.copy(p);
      camera.lookAt(look.x, 2.2, look.z);
    } else if (state.tour === "walk") {
      const t = (simTime * 0.032) % 1;
      const p = walkCurve.getPointAt(t);
      const look = walkCurve.getPointAt((t + 0.03) % 1);
      camera.position.copy(p);
      camera.position.y += Math.sin(simTime * 5.2) * 0.04;
      camera.lookAt(look.x, 2.0, look.z);
    } else if (state.tour === "day") {
      const seg = (simTime * 0.042) % 5;
      const stops = [
        [[14, 5.2, -4], [-14, 3.0, -16], 7.8],
        [[4, 5.8, -28], [0, 2.2, -48], 10.5],
        [[40, 11.2, 14.5], [72, 10.5, -2.5], 13.5],
        [[-38, 12.2, 15.5], [-66, 8.8, -2.5], 16.5],
        [[20, 9.5, 21], [0, 3.0, 0], 18.4]
      ];
      const i0 = Math.floor(seg), i1 = (i0 + 1) % stops.length, f = seg - i0;
      const s = f * f * (3 - 2 * f);
      camera.position.set(
        stops[i0][0][0] + (stops[i1][0][0] - stops[i0][0][0]) * s,
        stops[i0][0][1] + (stops[i1][0][1] - stops[i0][0][1]) * s,
        stops[i0][0][2] + (stops[i1][0][2] - stops[i0][0][2]) * s
      );
      camera.lookAt(
        stops[i0][1][0] + (stops[i1][1][0] - stops[i0][1][0]) * s,
        stops[i0][1][1] + (stops[i1][1][1] - stops[i0][1][1]) * s,
        stops[i0][1][2] + (stops[i1][1][2] - stops[i0][1][2]) * s
      );
      state.hour = stops[i0][2] + (stops[i1][2] - stops[i0][2]) * s;
    } else if (state.tour === "wander") {
      const fwd = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0);
      const strafe = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
      const spd = 5.4 * dt;
      walkPos.x += (Math.sin(walkYaw) * fwd - Math.cos(walkYaw) * strafe) * spd;
      walkPos.z += (Math.cos(walkYaw) * fwd + Math.sin(walkYaw) * strafe) * spd;
      walkPos.x = Math.max(-72, Math.min(62, walkPos.x));
      walkPos.z = Math.max(-72, Math.min(50, walkPos.z));
      walkPos.y = groundHeight(walkPos.x, walkPos.z) + 1.72;
      camera.position.copy(walkPos);
      camera.lookAt(
        walkPos.x + Math.sin(walkYaw) * Math.cos(walkPitch) * 6,
        walkPos.y + Math.sin(walkPitch) * 6,
        walkPos.z + Math.cos(walkYaw) * Math.cos(walkPitch) * 6
      );
      const near = people.findNearest(walkPos.x, walkPos.z, 6.2);
      if (callbacks.onNearby) callbacks.onNearby(near ? near.info : null);
    } else if (state.tour === "ride") {
      const info = vehicles.updatePlayerScooter(dt, keys, nightFactor);
      const backX = info.pos.x - Math.sin(info.yaw) * 4.8;
      const backZ = info.pos.z - Math.cos(info.yaw) * 4.8;
      camera.position.lerp(new THREE.Vector3(backX, 2.65, backZ), 0.14);
      camera.lookAt(info.pos.x + Math.sin(info.yaw) * 5, 1.45, info.pos.z + Math.cos(info.yaw) * 5);
      if (callbacks.onScooterHud) callbacks.onScooterHud(info.kmh);
      const near = people.findNearest(info.pos.x, info.pos.z, 7.5);
      if (callbacks.onNearby) callbacks.onNearby(near ? near.info : null);
    } else {
      if (state.followResident) {
        const res = people.getById(state.followResident);
        if (res) {
          const pose = computeResidentPose(res);
          controls.target.lerp(new THREE.Vector3(...pose.target), 0.1);
          camera.position.lerp(new THREE.Vector3(...pose.pos), 0.08);
        }
      } else if (camGoal) {
        camera.position.lerp(camGoal.pos, 0.075);
        controls.target.lerp(camGoal.target, 0.085);
        if (camera.position.distanceTo(camGoal.pos) < 0.25) camGoal = null;
      }
      controls.update();
    }

    if (callbacks.onTick && Math.floor(now / 150) !== Math.floor((now - dt * 1000) / 150)) {
      callbacks.onTick(state.hour, people.getSnapshot());
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(frame);

  return {
    state,
    setPlace,
    setTour,
    setFestival,
    focusFloat,
    setQuality,
    setArchPaint: t => city.setArchPaint(t),
    followResident,
    applyCameraImmediate,
    snapshot,
    getResidentsSnapshot: () => people.getSnapshot(),
    dispose: () => { window.removeEventListener("resize", resize); renderer.dispose(); }
  };
}
