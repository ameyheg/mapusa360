import { PARADE_PATH } from "./mapusa-data.js";

// Creates all 9 Mapusa market & festival transformations reusing Margao360 SDF sculptures
// with theatrical lighting, royal float chassis, open-truss Ferris wheel, and additive halos.
export function createFestivals(THREE, root, sculptureLib, art, tex = null) {
  const modeGroups = new Map();
  const paradeFloats = new Map();
  const curve = new THREE.CatmullRomCurve3(
    PARADE_PATH.map(([x, z]) => new THREE.Vector3(x, 0.08, z)),
    false,
    "centripetal"
  );

  let ferrisWheel = null;
  let ferrisGondolas = [];
  let marqueeBulbs = [];
  let confetti = null;
  let dholTroupe = [];
  let troupeLight = null;
  let activeMode = "everyday";
  let paradeLoaded = { carnival: false, shigmo: false, narkasur: false };
  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  const mat = (c, r = 0.6, m = 0.1, extra = {}) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
  const glowMat = (c, intensity = 1.6) =>
    new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: intensity, roughness: 0.3 });
  const brassMat = mat("#e3b659", 0.25, 0.88);
  const darkSteel = mat("#2a323b", 0.42, 0.78);
  const woodMat = mat("#5b3a22", 0.78, 0.04);

  function addHalo(parent, x, y, z, color, size = 2.6, opacity = 0.55) {
    if (!tex || !tex.lampHalo) return null;
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex.lampHalo,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    sp.position.set(x, y, z);
    sp.scale.set(size, size, 1);
    parent.add(sp);
    return sp;
  }

  function makeGroup(name) {
    const g = new THREE.Group();
    g.name = name;
    g.visible = false;
    root.add(g);
    modeGroups.set(name, g);
    return g;
  }

  function addGarlandString(parent, p1, p2, segs = 14, sag = 0.95, colors = ["#f5a400", "#ff5e00", "#fff2cf"], radius = 0.11, emissive = false) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      pts.push(new THREE.Vector3(
        p1[0] + (p2[0] - p1[0]) * t,
        p1[1] + (p2[1] - p1[1]) * t - Math.sin(t * Math.PI) * sag,
        p1[2] + (p2[2] - p1[2]) * t
      ));
    }
    // Delicate catenary wire supporting the blossoms/bulbs
    const wire = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: "#2d2a26", transparent: true, opacity: 0.45 })
    );
    parent.add(wire);
    const sphGeo = new THREE.SphereGeometry(radius, 8, 6);
    const mats = colors.map(c => (emissive ? glowMat(c, 1.85) : mat(c, 0.72)));
    pts.forEach((pt, i) => {
      const b = new THREE.Mesh(sphGeo, mats[i % mats.length]);
      b.position.copy(pt);
      parent.add(b);
    });
  }

  // Turned brass finial profile for royal parade float corners
  const finialGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.16, 0.06), new THREE.Vector2(0.12, 0.2),
    new THREE.Vector2(0.18, 0.34), new THREE.Vector2(0.08, 0.56), new THREE.Vector2(0.02, 0.76)
  ], 10);

  // Ornate multi-tiered royal parade float wagon with scalloped skirt, brass finials & theatrical lighting!
  function makeFloatBase(name, skirtHex, trimHex = "#f0b963", lightTint = "#ffdda0", upTint = "#ffaa66") {
    const g = new THREE.Group();
    g.name = name;

    // Heavy undercarriage frame & steel wheels tucked under skirt
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 6.6), darkSteel);
    chassis.position.y = 0.46;
    g.add(chassis);
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = mat("#1f2225", 0.85, 0.18);
    for (const sx of [-1.62, 1.62]) {
      for (const sz of [-2.15, 2.15]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(sx, 0.42, sz);
        g.add(w);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.31, 10), brassMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(sx, 0.42, sz);
        g.add(hub);
      }
    }

    // Main pleated royal cloth skirt body
    const skirtMat = mat(skirtHex, 0.58, 0.12);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.78, 7.1), skirtMat);
    deck.position.y = 0.76;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // Scalloped decorative gold border panels along both flanks
    const trimMat = mat(trimHex, 0.3, 0.72);
    const topBand = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.16, 7.28), trimMat);
    topBand.position.y = 1.18;
    g.add(topBand);
    const botBand = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.1, 7.22), trimMat);
    botBand.position.y = 0.39;
    g.add(botBand);
    for (const sx of [-1.96, 1.96]) {
      const faceY = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let z = -3.0; z <= 3.0; z += 1.0) {
        const pleat = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12, Math.PI, Math.PI), trimMat);
        pleat.rotation.y = faceY;
        pleat.position.set(sx, 0.52, z);
        g.add(pleat);
        // Draped marigold festoon loops along flanks (curving downward)
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 7, 12, Math.PI), mat(Math.abs(z) % 2 === 0 ? "#f59d1a" : "#ff5722", 0.72));
        loop.rotation.set(Math.PI, Math.PI / 2, 0);
        loop.position.set(sx + Math.sign(sx) * 0.04, 1.06, z);
        g.add(loop);
      }
    }

    // Raised ornate centre lotus pedestal deck (warm matte sandstone/cream so sculptures pop!)
    const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 5.6), mat("#d6c2a2", 0.78, 0.04));
    stageDeck.position.y = 1.32;
    stageDeck.receiveShadow = true;
    g.add(stageDeck);
    const stageRim = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.08, 5.72), brassMat);
    stageRim.position.y = 1.44;
    g.add(stageRim);

    // 4 Corner Turned Brass Finials & warm lantern globes
    for (const sx of [-1.85, 1.85]) {
      for (const sz of [-3.4, 3.4]) {
        const fin = new THREE.Mesh(finialGeo, brassMat);
        fin.position.set(sx, 1.24, sz);
        g.add(fin);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowMat("#ffe39a", 2.2));
        orb.position.set(sx, 2.08, sz);
        g.add(orb);
        addHalo(g, sx, 2.08, sz, "#ffd27d", 1.8, 0.5);
      }
    }

    // Chasing marquee perimeter bulbs around float cornice
    for (const sx of [-2.02, 2.02]) {
      for (let z = -3.2; z <= 3.2; z += 0.8) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), glowMat(Math.abs(z * 10) % 16 < 8 ? "#ffe48f" : trimHex, 2.2));
        bulb.position.set(sx, 1.18, z);
        g.add(bulb);
      }
    }
    for (const sz of [-3.65, 3.65]) {
      for (let x = -1.6; x <= 1.6; x += 0.8) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), glowMat("#ffe48f", 2.2));
        bulb.position.set(x, 1.18, sz);
        g.add(bulb);
      }
    }

    // DUAL theatrical spotlights (warm front-side key + dramatic uplight so every SDF sculpture gleams!)
    const keyL = new THREE.PointLight(lightTint, 34, 24, 1.25);
    keyL.position.set(2.8, 4.4, 3.6);
    g.add(keyL);
    const upL = new THREE.PointLight(upTint, 22, 18, 1.35);
    upL.position.set(-2.2, 2.6, 2.4);
    g.add(upL);

    const mount = new THREE.Group();
    mount.position.set(0, 1.48, 0);
    g.add(mount);
    return { group: g, mount };
  }

  // Smooth curved striped dome umbrella profile for Friday Market
  const umbDomeGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0.72), new THREE.Vector2(0.55, 0.66), new THREE.Vector2(1.15, 0.48),
    new THREE.Vector2(1.7, 0.2), new THREE.Vector2(2.02, 0.0), new THREE.Vector2(2.02, -0.22)
  ], 10);

  // =========================================================================
  // 1) FRIDAY MARKET (Sukrara Bazaar)
  // =========================================================================
  const fridayG = makeGroup("friday");
  const umbCols = ["#e35624", "#1b8786", "#f0b408", "#c42959", "#3472cb", "#3a883f"];
  const stallSpots = [
    [-28, -27], [-25, -27], [-11, -27], [11, -27], [25, -27], [28, -27],
    [-29, -38], [-29, -46], [29, -38], [29, -46],
    [-10, -52], [10, -52], [-27, -53], [27, -53],
    [-9, -22], [9, -22], [-18, -11], [16, -11],
    [-31, -8], [30, -8], [37, -7]
  ];
  stallSpots.forEach(([sx, sz], i) => {
    const u = new THREE.Group();
    u.position.set(sx, 0, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.85, 8), woodMat);
    pole.position.y = 1.42;
    u.add(pole);
    const top = new THREE.Mesh(umbDomeGeo, mat(umbCols[i % umbCols.length], 0.74, 0, { side: THREE.DoubleSide }));
    top.position.y = 2.65;
    top.castShadow = true;
    u.add(top);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), brassMat);
    finial.position.y = 3.4;
    u.add(finial);
    const matCloth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.9), mat("#e5cba0", 0.92));
    matCloth.position.y = 0.07;
    u.add(matCloth);
    // Woven shallow baskets with heaped produce/spices
    for (let k = -1; k <= 1; k++) {
      const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.16, 10), mat("#a87d4a", 0.9));
      bsk.position.set(k * 0.68, 0.17, 0.15);
      u.add(bsk);
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.33, 8, 6), mat(umbCols[(i + k + 4) % umbCols.length], 0.85));
      mound.scale.set(1.06, 0.66, 1.06);
      mound.position.set(k * 0.68, 0.28, 0.15);
      u.add(mound);
    }
    fridayG.add(u);
  });
  addGarlandString(fridayG, [-14, 7.6, -19], [14, 7.6, -19], 22, 1.25, ["#f5a400", "#ff4d2e", "#1d9a8c"], 0.15, false);
  addGarlandString(fridayG, [-24, 5.4, -27], [24, 5.4, -27], 26, 1.4, ["#f2b705", "#e85d26", "#fff0c4"], 0.13, false);

  // =========================================================================
  // 2) MILAGRES FEAST (St. Jerome's / Our Lady of Miracles)
  // =========================================================================
  const milagresG = makeGroup("milagres");
  for (let x = 24; x <= 56; x += 10.5) {
    addGarlandString(milagresG, [x, 6.2, -9.8], [x, 6.2, 4.8], 16, 1.15, ["#fff8ea", "#f0b963", "#6bb3e0"], 0.14, true);
  }
  addGarlandString(milagresG, [61, 13.0, -9], [61, 13.0, 4], 18, 1.45, ["#fff7de", "#f5c451"], 0.16, true);
  addGarlandString(milagresG, [55, 8.6, -10], [62, 15.8, -2.5], 12, 0.8, ["#fff7de", "#f5c451"], 0.13, true);
  addGarlandString(milagresG, [55, 8.6, 5], [62, 15.8, -2.5], 12, 0.8, ["#fff7de", "#f5c451"], 0.13, true);
  for (let z = -8; z <= 3; z += 5.5) {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 2.9), mat("#f5efe2", 0.7));
    tbl.position.set(57.2, 0.45, z);
    milagresG.add(tbl);
    for (let c = -1; c <= 1; c++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat("#ffcb48", 2.6));
      fl.position.set(57.2, 1.08, z + c * 0.75);
      milagresG.add(fl);
      addHalo(milagresG, 57.2, 1.12, z + c * 0.75, "#ffbd4a", 1.8, 0.65);
    }
  }
  const milagresLight = new THREE.PointLight("#ffd688", 32, 38, 1.3);
  milagresLight.position.set(57, 8.5, -2.5);
  milagresG.add(milagresLight);

  // =========================================================================
  // 3) BODGESHWAR ZATRA (Engineering-Grade Open-Truss Giant Ferris Wheel!)
  // =========================================================================
  const zatraG = makeGroup("zatra");

  // Ornate Illuminated Temple Torana Welcome Arch at Maidan entrance
  const archX = 21, archZ = 35;
  for (const dz of [-4.6, 4.6]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 1.3), mat("#d9cfc0", 0.72));
    base.position.set(archX, 0.4, archZ + dz);
    zatraG.add(base);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.2, 0.95), mat("#e09826", 0.45, 0.25));
    p.position.set(archX, 4.4, archZ + dz);
    zatraG.add(p);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.04, 6.4, 0.14), glowMat("#ffe17d", 1.9));
    strip.position.set(archX, 4.4, archZ + dz + (dz > 0 ? -0.46 : 0.46));
    zatraG.add(strip);
    const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), glowMat("#ff5a36", 2.0));
    topOrb.position.set(archX, 8.35, archZ + dz);
    zatraG.add(topOrb);
    addHalo(zatraG, archX, 8.35, archZ + dz, "#ffaa44", 3.2, 0.65);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.65, 10.6), mat("#b83324", 0.5, 0.2));
  archBeam.position.set(archX, 8.2, archZ);
  zatraG.add(archBeam);
  if (tex && tex.signTexture) {
    const signTex = tex.signTexture("BODGESHWAR ZATRA", "MAPUSA · GUARDIAN FAIR", "#7a1f16", "#ffe28a", "#ffb84d");
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.4), new THREE.MeshStandardMaterial({ map: signTex, emissive: "#ffb347", emissiveIntensity: 0.4, emissiveMap: signTex, roughness: 0.35 }));
    sp.position.set(archX - 0.62, 8.2, archZ);
    sp.rotation.y = -Math.PI / 2;
    zatraG.add(sp);
  }

  // Raised circular fairground ride deck with safety rim
  const wheelRoot = new THREE.Group();
  wheelRoot.position.set(40, 12.2, 43);
  wheelRoot.rotation.y = -0.58;
  const deckPad = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 7.6), mat("#454b52", 0.78, 0.2));
  deckPad.position.y = -11.95;
  deckPad.receiveShadow = true;
  wheelRoot.add(deckPad);
  const deckRim = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.14, 7.8), glowMat("#ffd166", 1.4));
  deckRim.position.y = -11.72;
  wheelRoot.add(deckRim);

  // Twin Open-Truss Steel A-Frame Towers (X-braced legs, horizontal struts & heavy hub!)
  function addStrut(parent, pA, pB, r = 0.08, m = darkSteel) {
    const vA = new THREE.Vector3(...pA);
    const vB = new THREE.Vector3(...pB);
    const len = vA.distanceTo(vB);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), m);
    mesh.position.copy(vA).add(vB).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vB.clone().sub(vA).normalize());
    mesh.castShadow = true;
    parent.add(mesh);
  }
  for (const sz of [-1.75, 1.75]) {
    addStrut(wheelRoot, [-4.9, -11.7, sz], [0, 0, sz], 0.22, darkSteel);
    addStrut(wheelRoot, [4.9, -11.7, sz], [0, 0, sz], 0.22, darkSteel);
    addStrut(wheelRoot, [-3.6, -11.7, sz], [-0.4, 0, sz], 0.11, darkSteel);
    addStrut(wheelRoot, [3.6, -11.7, sz], [0.4, 0, sz], 0.11, darkSteel);
    // Horizontal cross-bars & diagonal X-bracing
    for (let h = 0.22; h <= 0.78; h += 0.28) {
      const y = -11.7 + h * 11.7;
      const hw = 4.9 * (1 - h);
      addStrut(wheelRoot, [-hw, y, sz], [hw, y, sz], 0.08, mat("#4b5563", 0.4, 0.75));
      if (h < 0.7) {
        const y2 = -11.7 + (h + 0.28) * 11.7;
        const hw2 = 4.9 * (1 - (h + 0.28));
        addStrut(wheelRoot, [-hw, y, sz], [hw2, y2, sz], 0.055, mat("#4b5563", 0.4, 0.75));
        addStrut(wheelRoot, [hw, y, sz], [-hw2, y2, sz], 0.055, mat("#4b5563", 0.4, 0.75));
      }
    }
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.55, 14), brassMat);
    hubCap.rotation.x = Math.PI / 2;
    hubCap.position.set(0, 0, sz);
    wheelRoot.add(hubCap);
  }
  addStrut(wheelRoot, [0, 0, -2.0], [0, 0, 2.0], 0.28, mat("#d9dee3", 0.3, 0.85));

  // Rotating Wheel Assembly: Double Concentric Truss Rims + 24 Tension Spokes + Marquee Bulbs!
  ferrisWheel = new THREE.Group();
  const outerR = 9.2, innerR = 7.95;
  const gondolaPalette = ["#ff4d6d", "#00c2d1", "#ffb703", "#8d3fd6", "#2ec4b6", "#ff6b35"];
  const rimSteel = mat("#eef2f6", 0.35, 0.75);
  for (const sz of [-0.95, 0.95]) {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.13, 8, 48), rimSteel);
    outerRim.position.z = sz;
    ferrisWheel.add(outerRim);
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(innerR, 0.085, 8, 48), rimSteel);
    innerRim.position.z = sz;
    ferrisWheel.add(innerRim);
    // Warm neon accent band inside outer rim
    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(outerR - 0.18, 0.055, 6, 48), glowMat("#ffd166", 1.8));
    neonRim.position.z = sz;
    ferrisWheel.add(neonRim);
  }
  // Glowing starburst centre hub
  const hubStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), glowMat("#ffe38a", 2.1));
  hubStar.scale.set(1, 1, 2.4);
  ferrisWheel.add(hubStar);
  addHalo(ferrisWheel, 0, 0, 1.35, "#ffd06b", 5.8, 0.55);

  ferrisGondolas = [];
  marqueeBulbs = [];
  const spokeCount = 12;
  for (let i = 0; i < spokeCount * 2; i++) {
    const a = (i / (spokeCount * 2)) * Math.PI * 2;
    const x1 = Math.cos(a) * outerR, y1 = Math.sin(a) * outerR;
    for (const sz of [-0.95, 0.95]) {
      addStrut(ferrisWheel, [0, 0, sz], [x1, y1, sz], 0.042, rimSteel);
    }
    // Truss lacing between inner & outer rim
    const aNext = ((i + 0.5) / (spokeCount * 2)) * Math.PI * 2;
    addStrut(ferrisWheel, [Math.cos(a) * innerR, Math.sin(a) * innerR, -0.95], [Math.cos(aNext) * outerR, Math.sin(aNext) * outerR, -0.95], 0.035, rimSteel);
    addStrut(ferrisWheel, [Math.cos(a) * innerR, Math.sin(a) * innerR, 0.95], [Math.cos(aNext) * outerR, Math.sin(aNext) * outerR, 0.95], 0.035, rimSteel);
    addStrut(ferrisWheel, [x1, y1, -0.95], [x1, y1, 0.95], 0.055, rimSteel);

    // Chasing marquee bulbs around front/back rims
    const bMat = glowMat(i % 2 === 0 ? "#ffd46b" : "#ff6b6b", 2.2);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bMat);
    bulb.position.set(x1, y1, 1.08);
    ferrisWheel.add(bulb);
    marqueeBulbs.push(bMat);
  }

  // 12 Sculpted Open-Frame Upright Gondola Cabins!
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const gPivot = new THREE.Group();
    gPivot.position.set(Math.cos(a) * outerR, Math.sin(a) * outerR, 0);
    const cHex = gondolaPalette[i % gondolaPalette.length];
    // Hanger yoke
    addStrut(gPivot, [0, 0, -0.78], [0, -0.45, -0.68], 0.035, brassMat);
    addStrut(gPivot, [0, 0, 0.78], [0, -0.45, 0.68], 0.035, brassMat);
    // Open-frame gondola body (lower tub, corner posts, scalloped roof, warm cabin glow!)
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.56, 1.48), mat(cHex, 0.36, 0.25));
    tub.position.y = -1.28;
    tub.castShadow = true;
    gPivot.add(tub);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.54), brassMat);
    trim.position.y = -0.98;
    gPivot.add(trim);
    for (const sx of [-0.54, 0.54]) {
      for (const sz of [-0.66, 0.66]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.85, 6), brassMat);
        post.position.set(sx, -0.66, sz);
        gPivot.add(post);
      }
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.42, 4), mat(cHex, 0.42, 0.2));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(0.95, 1, 1.15);
    roof.position.y = -0.2;
    gPivot.add(roof);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glowMat("#fff1be", 2.4));
    lamp.position.y = -0.58;
    gPivot.add(lamp);
    ferrisWheel.add(gPivot);
    ferrisGondolas.push(gPivot);
  }
  wheelRoot.add(ferrisWheel);
  zatraG.add(wheelRoot);

  // Refined Open Striped Sweet & Bangle Fairground Stalls (NO plain neon boxes!)
  const stallDefs = [
    ["#b8342a", "#fff3dc", "MITHAI & LADOO"],
    ["#d99116", "#fff7e3", "BANGLES & BEADS"],
    ["#6d276b", "#fde8f2", "TOYS & BALLOONS"],
    ["#1a7470", "#e6f7f5", "HOT CHANA & CHAI"]
  ];
  stallDefs.forEach(([c1, c2, lbl], i) => {
    const sg = new THREE.Group();
    sg.position.set(27 + i * 5.6, 0, 52.5);
    // Wooden counter
    const ctr = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 2.5), mat("#5a3b26", 0.78));
    ctr.position.y = 0.5;
    sg.add(ctr);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(4.26, 0.75, 2.56), mat(c1, 0.72));
    drape.position.y = 0.42;
    sg.add(drape);
    // Glowing sweet/bangle display trays
    for (let k = -1; k <= 1; k++) {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.0), glowMat(k === 0 ? "#ffcf66" : "#ff8f5c", 0.85));
      tray.position.set(k * 1.25, 1.08, -0.3);
      sg.add(tray);
    }
    for (const sx of [-1.95, 1.95]) {
      for (const sz of [-1.15, 1.15]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.85, 6), woodMat);
        post.position.set(sx, 1.42, sz);
        sg.add(post);
      }
    }
    // Striped pitched canopy roof
    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 3.05), mat(s % 2 === 0 ? c1 : c2, 0.74));
      stripe.position.set(-1.76 + s * 0.88, 2.98, 0);
      stripe.rotation.x = 0.18;
      sg.add(stripe);
    }
    // Hanging warm stall bulb
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat("#ffe89e", 2.5));
    bulb.position.set(0, 2.48, -0.1);
    sg.add(bulb);
    addHalo(sg, 0, 2.48, -0.1, "#ffd070", 2.4, 0.52);
    if (tex && tex.signTexture) {
      const sTex = tex.signTexture(lbl, "ZATRA STALL", c1, "#fff1c4", "#f0b963");
      const sb = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.62), new THREE.MeshStandardMaterial({ map: sTex, emissive: "#ffd98c", emissiveIntensity: 0.25, emissiveMap: sTex }));
      sb.position.set(0, 2.68, -1.32);
      sb.rotation.y = Math.PI;
      sg.add(sb);
    }
    zatraG.add(sg);
  });

  addGarlandString(zatraG, [-14, 7.2, 12], [14, 7.2, 12], 18, 1.2, ["#ffbe2e", "#ff595e", "#8ac926"], 0.14, true);
  addGarlandString(zatraG, [21, 8.2, 30], [42, 8.2, 30], 18, 1.1, ["#ffd166", "#ff6b6b"], 0.14, true);
  const zatraLight = new THREE.PointLight("#ffc86e", 42, 54, 1.2);
  zatraLight.position.set(37, 13, 41);
  zatraG.add(zatraLight);
  const zatraFill = new THREE.PointLight("#ff8c52", 24, 34, 1.4);
  zatraFill.position.set(34, 5, 50);
  zatraG.add(zatraFill);

  // =========================================================================
  // 4) AKASH KANDEEL (Faceted Diwali Star Lanterns & Warm Diyas)
  // =========================================================================
  const lanternsG = makeGroup("lanterns");
  function makeKandeel(x, y, z, color) {
    const k = new THREE.Group();
    k.position.set(x, y, z);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), glowMat(color, 1.9));
    k.add(core);
    for (let i = 0; i < 6; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.94, 4), glowMat("#ffe89e", 1.35));
      const a = (i / 6) * Math.PI * 2;
      cone.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
      cone.rotation.z = a - Math.PI / 2;
      k.add(cone);
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.34, 0.92, 6, 1, true), mat(color, 0.65, 0, { side: THREE.DoubleSide }));
    tail.position.y = -0.96;
    k.add(tail);
    addHalo(k, 0, 0, 0, color, 3.8, 0.55);
    return k;
  }
  const kCols = ["#ff8c1a", "#ff2e63", "#ffd523", "#00b4d8", "#ff6d00"];
  [
    [-16, 6.2, -12], [-8, 6.5, -13], [0, 7.0, -14.5], [8, 6.5, -13], [16, 6.2, -12],
    [28, 6.2, -2.5], [40, 6.6, -2.5], [-26, 6.2, -2.5], [-42, 6.5, -2.5],
    [0, 6.8, 12], [-6, 6.2, 16], [6, 6.2, 16]
  ].forEach(([x, y, z], i) => {
    lanternsG.add(makeKandeel(x, y, z, kCols[i % kCols.length]));
  });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat("#ffaa22", 2.6));
    d.position.set(Math.sin(a) * 7.35, 0.44, Math.cos(a) * 7.35);
    lanternsG.add(d);
    if (i % 2 === 0) addHalo(lanternsG, d.position.x, d.position.y + 0.08, d.position.z, "#ffae33", 1.35, 0.48);
  }
  for (let x = -11; x <= 11; x += 2.2) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat("#ffaa22", 2.6));
    d.position.set(x, 0.25, -18.5);
    lanternsG.add(d);
  }

  // =========================================================================
  // 5) CHRISTMAS (Milagres Star above New Baroque Gable, Full Tree & Wreaths)
  // =========================================================================
  const xmasG = makeGroup("christmas");
  const starG = new THREE.Group();
  starG.position.set(63.2, 24.8, -2.5);
  starG.rotation.y = -Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.32, i % 2 ? 1.85 : 3.0, 4), glowMat("#ffe885", 2.3));
    sp.rotation.z = (i / 8) * Math.PI * 2;
    sp.position.set(Math.sin(sp.rotation.z) * -0.92, Math.cos(sp.rotation.z) * 0.92, 0);
    starG.add(sp);
  }
  addHalo(starG, 0, 0, 0.2, "#ffe58a", 6.2, 0.65);
  xmasG.add(starG);

  const tree = new THREE.Group();
  tree.position.set(11.4, 0, 11.2);
  for (let tier = 0; tier < 5; tier++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.5 - tier * 0.42, 2.3, 14), mat("#175632", 0.85));
    cone.position.y = 1.4 + tier * 1.25;
    tree.add(cone);
    for (let b = 0; b < 9; b++) {
      const ba = (b / 9) * Math.PI * 2 + tier * 0.35;
      const rr = 2.05 - tier * 0.38;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat(b % 2 ? "#e63946" : "#ffd166", 2.3));
      orb.position.set(Math.cos(ba) * rr, 0.72 + tier * 1.25, Math.sin(ba) * rr);
      tree.add(orb);
    }
  }
  const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowMat("#ffe680", 2.8));
  topper.position.y = 7.75;
  tree.add(topper);
  addHalo(tree, 0, 7.75, 0, "#ffe88a", 3.0, 0.72);
  xmasG.add(tree);
  addGarlandString(xmasG, [-14, 7.2, -19], [14, 7.2, -19], 22, 1.0, ["#c92a2a", "#ffd43b", "#2f9e44"], 0.14, true);
  addGarlandString(xmasG, [22, 6.2, -9.8], [58, 6.2, -9.8], 26, 0.8, ["#fff3bf", "#e03131"], 0.12, true);

  // =========================================================================
  // 6) PARADE MODES — Margao360 SDF Sculptures on Royal Illuminated Floats!
  // =========================================================================
  const carnivalG = makeGroup("carnival");
  const shigmoG = makeGroup("shigmo");
  const narkasurG = makeGroup("narkasur");

  // Falling confetti for Carnival
  const cCount = 320;
  const cPos = new Float32Array(cCount * 3);
  const cCol = new Float32Array(cCount * 3);
  const palette = [new THREE.Color("#ff2e63"), new THREE.Color("#00c9d4"), new THREE.Color("#ffd523"), new THREE.Color("#8ac926")];
  for (let i = 0; i < cCount; i++) {
    cPos[i * 3] = (Math.random() - 0.5) * 68;
    cPos[i * 3 + 1] = 2 + Math.random() * 14;
    cPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    const pc = palette[i % palette.length];
    cCol[i * 3] = pc.r; cCol[i * 3 + 1] = pc.g; cCol[i * 3 + 2] = pc.b;
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute("position", new THREE.BufferAttribute(cPos, 3));
  cGeo.setAttribute("color", new THREE.BufferAttribute(cCol, 3));
  confetti = new THREE.Points(cGeo, new THREE.PointsMaterial({ size: 0.34, vertexColors: true }));
  carnivalG.add(confetti);

  // Authentic Margao360 Romtamel drum troupe marching cleanly outside float deck widths!
  for (let i = 0; i < 6; i++) {
    const holder = new THREE.Group();
    const fig = art.actor(holder, i, i % 3 === 0 ? "rath" : "dhol", 10 + i);
    fig.root.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    shigmoG.add(holder);
    dholTroupe.push({ mesh: holder, fig, offset: Math.floor(i / 2) * 0.012 + 0.045, side: i % 2 ? -2.75 : 2.75, phase: i * 0.7 });
  }
  troupeLight = new THREE.PointLight("#ffd696", 20, 16, 1.4);
  shigmoG.add(troupeLight);

  async function ensureCarnival() {
    if (paradeLoaded.carnival) return;
    paradeLoaded.carnival = true;
    addGarlandString(carnivalG, [-14, 7.2, -19], [14, 7.2, -19], 22, 1.1, ["#d61567", "#05bcce", "#f9b72c"], 0.14, true);
    const entries = [
      ["King Momo", "#c8125f", "#f9b72c", "carnival", "momo.mask", 0.96],
      ["Coastal Catch", "#006989", "#f9b72c", "sea", ["snapper.body", "bangdo.body"], 0.82],
      ["Sea Turtle & Reef", "#028090", "#90e0ef", "sea", ["turtle.body", "reef.body"], 0.82],
      ["Dancing Peacock", "#431163", "#05bcce", "sea", ["peacock.body"], 0.86],
      ["Market Harvest", "#d96d1e", "#f9b72c", "sea", ["coast.body"], 0.8],
      ["Bardez Trades", "#9e2a2b", "#f0b963", "sea", ["reef.body", "snapper.body"], 0.76]
    ];
    const [carnivalParts, seaParts] = await Promise.all([
      sculptureLib.loadPack("carnival"),
      sculptureLib.loadPack("sea")
    ]);
    const list = [];
    entries.forEach(([name, skirt, trim, pack, keys, sc], idx) => {
      const f = makeFloatBase(name, skirt, trim, "#fff0cf", "#ffd27a");
      const src = pack === "carnival" ? carnivalParts : seaParts;
      const arr = Array.isArray(keys) ? keys : [keys];
      arr.forEach((k, ki) => {
        if (!src[k]) return;
        const clone = src[k].clone(true);
        clone.scale.setScalar(sc);
        if (k === "momo.mask") {
          // Royal stepped crimson & gold throne dais supporting King Momo's mask!
          const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.52, 0.45, 12), mat("#9e124a", 0.55, 0.15));
          dais1.position.set(0, 0.22, -0.15);
          f.mount.add(dais1);
          const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.42, 12), brassMat);
          dais2.position.set(0, 0.64, -0.15);
          f.mount.add(dais2);
          const archShape = new THREE.Shape();
          archShape.absarc(0, 0, 1.42, 0, Math.PI, false);
          archShape.closePath();
          const tbGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.16, bevelEnabled: false, curveSegments: 20 });
          tbGeo.translate(0, 0, -0.08);
          const throneBack = new THREE.Mesh(tbGeo, mat("#7a0d3a", 0.5, 0.18));
          throneBack.position.set(0, 1.05, -0.62);
          f.mount.add(throneBack);
          const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 8, 28, Math.PI), brassMat);
          haloRing.position.set(0, 1.05, -0.54);
          f.mount.add(haloRing);
          clone.position.set(0, 1.65, 0.05);
        } else {
          if (arr.length > 1) clone.position.x = (ki - 0.5) * 1.4;
          clone.position.y += 1.22;
        }
        f.mount.add(clone);
      });
      carnivalG.add(f.group);
      list.push({ group: f.group, tBase: (idx * 0.145) % 1, name, head: null });
    });
    paradeFloats.set("carnival", list);
  }

  async function ensureShigmo() {
    if (paradeLoaded.shigmo) return;
    paradeLoaded.shigmo = true;
    addGarlandString(shigmoG, [-14, 7.2, -19], [14, 7.2, -19], 22, 1.1, ["#ff6a13", "#f9c80e", "#d61567"], 0.15, true);
    const [gods, shig] = await Promise.all([
      sculptureLib.loadPack("gods"),
      sculptureLib.loadPack("shigmo")
    ]);
    const cast = [
      ["Hanuman", "#c9461a", gods, ["hanuman.body", "hanuman.head"], "hanuman.head"],
      ["Krishna", "#1f4e8c", gods, ["krishna.body", "krishna.head", "cow.body"], "krishna.head"],
      ["Ganapati", "#b32d3b", gods, ["ganapati.body", "ganapati.head"], "ganapati.head"],
      ["Shiva", "#2b4d66", gods, ["shiva.body", "shiva.head"], "shiva.head"],
      ["Garuda", "#9b6a1f", gods, ["garuda.body", "garuda.head"], "garuda.head"],
      ["Matsya", "#006989", gods, ["matsya.body", "matsya.head"], "matsya.head"],
      ["Durga", "#8f1d2c", gods, ["durga.body", "durga.head"], "durga.head"],
      ["Narsimha", "#7d2413", shig, ["narsimha.body", "narsimha.head", "narsimha.foe", "prahlad.body"], "narsimha.head"],
      ["Ram & Ravana", "#4d2b57", shig, ["ram.body", "ravana.body", "ravana.head", "ravana.arm"], "ravana.head"]
    ];
    const list = [];
    cast.forEach(([name, skirt, src, keys, headKey], idx) => {
      const f = makeFloatBase(name, skirt, "#ffc44a", "#ffe7b5", "#ff9e52");
      let headRef = null;
      keys.forEach(k => {
        if (!src[k]) return;
        const clone = src[k].clone(true);
        clone.scale.setScalar(0.95);
        f.mount.add(clone);
        if (k === headKey) headRef = clone;
      });
      shigmoG.add(f.group);
      list.push({ group: f.group, tBase: idx * 0.105, name, head: headRef });
    });
    paradeFloats.set("shigmo", list);
  }

  async function ensureNarkasur() {
    if (paradeLoaded.narkasur) return;
    paradeLoaded.narkasur = true;
    const [demons, sets] = await Promise.all([
      sculptureLib.loadPack("narkasur"),
      sculptureLib.loadPack("sets")
    ]);
    const cast = [
      ["Narakasura", "#772d30", "narakasura", "fort.body"],
      ["The Shield Bearer", "#36504b", "shield", "fort.body"],
      ["Lord of Pragjyotisha", "#333f67", "lord", "palace.body"],
      ["The Last Stand", "#964b29", "stand", "volcano.body"],
      ["The Serpent King", "#145053", "serpent", "serpentset.body"],
      ["The Ashen Giant", "#482856", "ashen", "ashes.body"],
      ["The Fire Crown", "#902031", "fire", "volcano.body"]
    ];
    const list = [];
    cast.forEach(([name, skirt, prefix, setKey], idx) => {
      const f = makeFloatBase(name, skirt, "#ff7a2b", "#ffbc75", "#ff5e22");
      if (sets[setKey]) {
        const bg = sets[setKey].clone(true);
        bg.scale.setScalar(0.65);
        bg.position.set(0, 0, -1.3);
        f.mount.add(bg);
      }
      if (demons[`${prefix}.body`]) f.mount.add(demons[`${prefix}.body`].clone(true));
      let headRef = null, armRef = null;
      if (demons[`${prefix}.head`]) { headRef = demons[`${prefix}.head`].clone(true); f.mount.add(headRef); }
      if (demons[`${prefix}.arm`]) { armRef = demons[`${prefix}.arm`].clone(true); f.mount.add(armRef); }
      if (demons[`${prefix}.snakes`]) f.mount.add(demons[`${prefix}.snakes`].clone(true));
      narkasurG.add(f.group);
      list.push({ group: f.group, tBase: idx * 0.135, name, head: headRef, arm: armRef });
    });
    paradeFloats.set("narkasur", list);
  }

  async function setMode(mode) {
    activeMode = mode;
    for (const [k, g] of modeGroups.entries()) {
      g.visible = k === mode;
    }
    try {
      if (mode === "carnival") await ensureCarnival();
      if (mode === "shigmo") await ensureShigmo();
      if (mode === "narkasur") await ensureNarkasur();
    } catch (err) {
      console.warn("Sculpture pack load error:", err);
    }
  }

  function update(dt, time, moving = true) {
    if (activeMode === "zatra" && ferrisWheel) {
      if (moving) ferrisWheel.rotation.z += dt * 0.24;
      ferrisGondolas.forEach(g => { g.rotation.z = -ferrisWheel.rotation.z; });
      marqueeBulbs.forEach((bm, i) => {
        const wave = 0.65 + 0.35 * Math.sin(time * 5.0 + i * 0.65);
        bm.emissiveIntensity = 1.4 + wave * 1.4;
      });
    }
    if (activeMode === "carnival" && confetti && moving) {
      const attr = confetti.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * 1.4;
        if (y < 0.2) y = 14 + Math.random() * 2;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
    const list = paradeFloats.get(activeMode);
    if (list) {
      const speed = moving ? 0.008 : 0;
      list.forEach((f, idx) => {
        const t = (f.tBase + time * speed) % 1;
        curve.getPointAt(t, tmpPos);
        curve.getTangentAt(t, tmpTan);
        f.group.position.copy(tmpPos);
        f.group.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
        if (f.head) f.head.rotation.y = Math.sin(time * 1.2 + idx) * 0.16;
        if (f.arm) f.arm.rotation.x = Math.sin(time * 2.1 + idx) * 0.22;
      });
    }
    if (activeMode === "shigmo") {
      dholTroupe.forEach((d, idx) => {
        const t = (0.04 + d.offset + time * (moving ? 0.008 : 0)) % 1;
        curve.getPointAt(t, tmpPos);
        curve.getTangentAt(t, tmpTan);
        const rx = -tmpTan.z, rz = tmpTan.x;
        d.mesh.position.set(tmpPos.x + rx * d.side, 0.08, tmpPos.z + rz * d.side);
        d.mesh.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
        if (idx === 2 && troupeLight) troupeLight.position.set(tmpPos.x, 3.2, tmpPos.z);
        art.stridePose(d.fig, time * 1.4, d.phase, moving ? 0.85 : 0);
        if (d.fig.arms?.[0]?.userData?.beater && art.dholHands) {
          const beat = 6.3 * time + d.phase;
          art.dholHands(d.fig, 0.5 - 0.5 * Math.cos(beat), 0.5 + 0.5 * Math.cos(beat));
        }
      });
    }
  }

  function getFloatPose(mode, index) {
    const list = paradeFloats.get(mode);
    if (!list || !list.length) return null;
    const f = list[((index - 1) % list.length + list.length) % list.length];
    const p = f.group.position;
    const yaw = f.group.rotation.y;
    return {
      pos: [p.x + Math.sin(yaw + 0.56) * 12.2, p.y + 4.55, p.z + Math.cos(yaw + 0.56) * 12.2],
      target: [p.x, p.y + 3.25, p.z]
    };
  }

  return { setMode, update, getFloatPose, get activeMode() { return activeMode; } };
}
