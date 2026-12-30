import { groundHeight, SURROUND_BUILDINGS } from "./mapusa-data.js";
import { createMargaoTrees } from "./margao-trees.js";

// Clean, high-craft Goan architectural builder for central Mapusa.
// Deliberately clutter-free: no messy utility cables, drums, or trash props.
export function buildMapusaCity(THREE, tex) {
  const root = new THREE.Group();
  root.name = "MapusaCity";

  const paintableArchMats = [];
  const lampBulbs = [];
  const lampHalos = [];
  const animatedBells = [];
  const flags = [];
  const nightGlowMats = [];
  const nightLights = []; // { light, base }

  const mat = (color, roughness = 0.78, metalness = 0.04, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  // Multi-channel PBR materials (albedo + bump maps)
  const whiteLime = mat("#f9f6ef", 0.74, 0.02, { map: tex.stucco, bumpMap: tex.stuccoBump, bumpScale: 0.04 });
  const warmPlaster = mat("#f3e9d6", 0.76, 0.02, { map: tex.stucco, bumpMap: tex.stuccoBump, bumpScale: 0.04 });
  const creamTrim = mat("#f5efe2", 0.68, 0.03, { bumpMap: tex.stuccoBump, bumpScale: 0.02 });
  const roofMat = mat("#ffffff", 0.76, 0.04, { map: tex.roofTile, bumpMap: tex.roofBump, bumpScale: 0.14 });
  const ridgeTileMat = mat("#8b3220", 0.74, 0.04);
  const lateriteMat = mat("#eccfc6", 0.86, 0.02, { map: tex.laterite, bumpMap: tex.lateriteBump, bumpScale: 0.14 });
  const darkStone = mat("#3b3f44", 0.78, 0.12, { bumpMap: tex.asphaltBump, bumpScale: 0.04 });
  const graniteMat = mat("#5a5c60", 0.62, 0.14);
  const ironMat = mat("#1f2429", 0.42, 0.78);
  const woodMat = mat("#5c3a22", 0.74, 0.05);
  const teakDoorMat = mat("#4a2915", 0.62, 0.06);
  const bronzeMat = mat("#7b5b34", 0.34, 0.82);
  const brassMat = mat("#e3b659", 0.24, 0.9);
  const glassDarkMat = new THREE.MeshPhysicalMaterial({
    color: "#1b2c3b",
    roughness: 0.12,
    metalness: 0.25,
    reflectivity: 0.9,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    emissive: "#ffbe6b",
    emissiveIntensity: 0.04
  });
  nightGlowMats.push(glassDarkMat);

  const shopGlowMat = new THREE.MeshStandardMaterial({
    color: "#1e252b",
    emissive: "#ffb85c",
    emissiveIntensity: 0.08,
    roughness: 0.25,
    metalness: 0.2
  });
  nightGlowMats.push(shopGlowMat);

  const asphaltMat = mat("#cfd4da", 0.88, 0.02, {
    map: tex.asphalt,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.065
  });
  const paveMat = mat("#f0e6d8", 0.84, 0.02, {
    map: tex.paving,
    bumpMap: tex.pavingBump,
    bumpScale: 0.09
  });
  const sidewalkMat = mat("#ebe5da", 0.84, 0.02, {
    map: tex.sidewalk,
    bumpMap: tex.pavingBump,
    bumpScale: 0.04
  });
  const corrRoofMat = mat("#265d7c", 0.44, 0.56, {
    bumpMap: tex.corrBump,
    bumpScale: 0.14
  });

  const archPaintMat = mat("#b45032", 0.72, 0.03, {
    map: tex.stucco,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.045
  });
  paintableArchMats.push(archPaintMat);

  // Cached wall & shutter materials to keep draw calls & shader count lean
  const wallMatCache = new Map();
  const shutterMatCache = new Map();
  const getWallMat = hex => {
    if (!wallMatCache.has(hex)) {
      wallMatCache.set(hex, mat(hex, 0.76, 0.02, { map: tex.stucco, bumpMap: tex.stuccoBump, bumpScale: 0.04 }));
    }
    return wallMatCache.get(hex);
  };
  const getShutterMat = hex => {
    if (!shutterMatCache.has(hex)) {
      shutterMatCache.set(hex, mat(hex, 0.66, 0.05, { bumpMap: tex.louverBump, bumpScale: 0.09 }));
    }
    return shutterMatCache.get(hex);
  };

  function addBox(parent, w, h, d, material, x = 0, y = 0, z = 0, cast = true, receive = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  function addCyl(parent, rt, rb, h, seg, material, x = 0, y = 0, z = 0, cast = true) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function addSign(parent, title, subtitle, w, h, x, y, z, rotY = 0, bg = "#163532", ink = "#f5d79b") {
    const st = tex.signTexture(title, subtitle, bg, ink);
    // Shift backing frame well behind sign face (front of frame is 0.04m behind PlaneGeometry) to eliminate z-fighting
    const frame = addBox(parent, w + 0.14, h + 0.14, 0.08, ironMat, x, y, z, false, false);
    frame.rotation.y = rotY;
    frame.position.set(x - Math.sin(rotY) * 0.08, y, z - Math.cos(rotY) * 0.08);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: st,
        roughness: 0.42,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      })
    );
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    parent.add(m);
    return m;
  }

  // True ridged hipped Mangalore-tiled roof with properly scaled UVs (zero pyramid pinching!)
  function addHipRoof(parent, w, d, h, x, y, z, matOverride = roofMat, addCaps = true) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const hw = w / 2, hd = d / 2;
    const alongX = w >= d;
    const ridgeHalf = Math.max(0.15, Math.abs(w - d) * 0.5);
    const rx1 = alongX ? -ridgeHalf : 0, rx2 = alongX ? ridgeHalf : 0;
    const rz1 = alongX ? 0 : -ridgeHalf, rz2 = alongX ? 0 : ridgeHalf;

    // 4 bottom corners: BL(-hw,-hd), BR(hw,-hd), FR(hw,hd), FL(-hw,hd)
    const p = [];
    const uv = [];
    const pushTri = (a, b, c, ua, ub, uc) => {
      p.push(...a, ...b, ...c);
      uv.push(...ua, ...ub, ...uc);
    };
    const tileU = 0.24, tileV = 0.34;
    if (alongX) {
      const rL = [rx1, h, 0], rR = [rx2, h, 0];
      const bl = [-hw, 0, -hd], br = [hw, 0, -hd], fr = [hw, 0, hd], fl = [-hw, 0, hd];
      const slopeLen = Math.hypot(hd, h);
      // Front slope (+Z)
      pushTri(fl, fr, rR, [0, 0], [w * tileU, 0], [(hw + rx2) * tileU, slopeLen * tileV]);
      pushTri(fl, rR, rL, [0, 0], [(hw + rx2) * tileU, slopeLen * tileV], [(hw + rx1) * tileU, slopeLen * tileV]);
      // Back slope (-Z)
      pushTri(br, bl, rL, [0, 0], [w * tileU, 0], [(hw - rx1) * tileU, slopeLen * tileV]);
      pushTri(br, rL, rR, [0, 0], [(hw - rx1) * tileU, slopeLen * tileV], [(hw - rx2) * tileU, slopeLen * tileV]);
      // Hip triangles (Left -X, Right +X)
      const hLen = Math.hypot(hw - ridgeHalf, h);
      pushTri(bl, fl, rL, [0, 0], [d * tileU, 0], [hd * tileU, hLen * tileV]);
      pushTri(fr, br, rR, [0, 0], [d * tileU, 0], [hd * tileU, hLen * tileV]);
    } else {
      const rB = [0, h, rz1], rF = [0, h, rz2];
      const bl = [-hw, 0, -hd], br = [hw, 0, -hd], fr = [hw, 0, hd], fl = [-hw, 0, hd];
      const slopeLen = Math.hypot(hw, h);
      // Right slope (+X)
      pushTri(fr, br, rB, [0, 0], [d * tileU, 0], [(hd - rz1) * tileU, slopeLen * tileV]);
      pushTri(fr, rB, rF, [0, 0], [(hd - rz1) * tileU, slopeLen * tileV], [(hd - rz2) * tileU, slopeLen * tileV]);
      // Left slope (-X)
      pushTri(bl, fl, rF, [0, 0], [d * tileU, 0], [(hd + rz2) * tileU, slopeLen * tileV]);
      pushTri(bl, rF, rB, [0, 0], [(hd + rz2) * tileU, slopeLen * tileV], [(hd + rz1) * tileU, slopeLen * tileV]);
      // Hip triangles (Front +Z, Back -Z)
      const hLen = Math.hypot(hd - ridgeHalf, h);
      pushTri(fl, fr, rF, [0, 0], [w * tileU, 0], [hw * tileU, hLen * tileV]);
      pushTri(br, bl, rB, [0, 0], [w * tileU, 0], [hw * tileU, hLen * tileV]);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matOverride);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    // Timber eaves fascia band around base
    addBox(g, w + 0.12, 0.2, d + 0.12, creamTrim, 0, -0.06, 0, false, true);
    if (addCaps) {
      // Terracotta ridge cap beam
      const rLen = ridgeHalf * 2 + 0.25;
      const cap = addBox(
        g,
        alongX ? rLen : 0.24,
        0.18,
        alongX ? 0.24 : rLen,
        ridgeTileMat,
        0, h + 0.04, 0,
        false, false
      );
      cap.name = "RidgeCap";
    }
    parent.add(g);
    return g;
  }

  function addGableRoof(parent, w, d, h, x, y, z, ridgeAlongX = true, matOverride = roofMat, gableWallMat = creamTrim) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    // Unrotated template: ridge runs along Z, slopes fall along ±X
    const span = ridgeAlongX ? d / 2 : w / 2;
    const len = ridgeAlongX ? w : d;
    const halfSpan = span + 0.45;
    const slope = Math.hypot(halfSpan, h);
    const ang = Math.atan2(h, halfSpan);
    const slabGeo = new THREE.BoxGeometry(slope, 0.14, len + 0.6);
    const slabU = slope * 0.34;
    const slabV = (len + 0.6) * 0.24;
    const uvAttr = slabGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * slabU, uvAttr.getY(i) * slabV);
    }

    for (const s of [-1, 1]) {
      const panel = new THREE.Mesh(slabGeo, matOverride);
      panel.position.set(s * halfSpan * 0.5, h * 0.5, 0);
      panel.rotation.z = -s * ang;
      panel.castShadow = true;
      panel.receiveShadow = true;
      g.add(panel);
    }
    // Terracotta ridge cap along Z
    addBox(g, 0.26, 0.18, len + 0.68, ridgeTileMat, 0, h + 0.05, 0, false, false);
    // Triangular gable end walls in XY plane closing both ends of Z
    const tri = new THREE.Shape();
    tri.moveTo(-span, 0);
    tri.lineTo(0, h - 0.02);
    tri.lineTo(span, 0);
    tri.closePath();
    const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.24, bevelEnabled: false });
    for (const sz of [-len / 2, len / 2 - 0.24]) {
      const gw = new THREE.Mesh(triGeo, gableWallMat);
      gw.position.z = sz;
      gw.castShadow = true;
      gw.receiveShadow = true;
      g.add(gw);
    }
    if (ridgeAlongX) g.rotation.y = Math.PI / 2;
    parent.add(g);
    return g;
  }

  // Real 3D recessed Goan window with sill, hood, mullioned reflective glass & louvered shutters
  function addWindowUnit(parent, x, y, z, rotY, shutterMat, w = 1.08, h = 1.65, arched = false, balcony = false) {
    const u = new THREE.Group();
    u.position.set(x, y, z);
    u.rotation.y = rotY;
    // Outer frame mouldings (projects slightly from wall)
    addBox(u, w + 0.22, 0.14, 0.18, creamTrim, 0, -h / 2 - 0.04, 0.06, false, true); // sill
    addBox(u, w + 0.26, 0.16, 0.2, creamTrim, 0, h / 2 + 0.08, 0.07, true, false); // lintel
    for (const sx of [-1, 1]) {
      addBox(u, 0.1, h + 0.12, 0.14, creamTrim, sx * (w / 2 + 0.05), 0, 0.04, false, false);
    }
    // Glass pane
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, h - 0.04), glassDarkMat);
    glass.position.z = 0.035;
    u.add(glass);
    if (arched) {
      const fan = new THREE.Mesh(new THREE.CircleGeometry(w / 2 - 0.02, 16, 0, Math.PI), glassDarkMat);
      fan.position.set(0, h / 2, 0.035);
      u.add(fan);
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + 0.04, 0.065, 8, 16, Math.PI), creamTrim);
      archRing.position.set(0, h / 2, 0.06);
      u.add(archRing);
    }
    // Delicate mullions
    addBox(u, 0.045, h, 0.04, creamTrim, 0, 0, 0.05, false, false);
    addBox(u, w, 0.045, 0.04, creamTrim, 0, 0.08, 0.05, false, false);
    // Open louvered wooden shutters flanking the frame
    const sw = w * 0.44;
    for (const sx of [-1, 1]) {
      const sh = addBox(u, sw, h - 0.04, 0.05, shutterMat, sx * (w / 2 + sw / 2 + 0.07), 0, 0.08, false, true);
      sh.rotation.y = sx * -0.22;
    }
    if (balcony) {
      // Classic Goan half-round or rectangular balustraded balcony!
      const bw = w + 0.56, bd = 0.78;
      addBox(u, bw, 0.14, bd, creamTrim, 0, -h / 2 - 0.08, bd / 2, true, true);
      // Curved corbels underneath
      for (const cx of [-bw * 0.34, bw * 0.34]) {
        addBox(u, 0.14, 0.28, 0.42, creamTrim, cx, -h / 2 - 0.26, 0.22, false, false);
      }
      // Top wrought-iron rail & thin balusters
      addBox(u, bw, 0.05, 0.05, ironMat, 0, -h / 2 + 0.68, bd - 0.05, false, false);
      addBox(u, 0.05, 0.05, bd, ironMat, -bw / 2 + 0.04, -h / 2 + 0.68, bd / 2, false, false);
      addBox(u, 0.05, 0.05, bd, ironMat, bw / 2 - 0.04, -h / 2 + 0.68, bd / 2, false, false);
      for (let bx = -bw / 2 + 0.1; bx <= bw / 2 - 0.08; bx += 0.22) {
        addCyl(u, 0.018, 0.018, 0.72, 6, ironMat, bx, -h / 2 + 0.32, bd - 0.05, false);
      }
    }
    parent.add(u);
  }

  // Round Goan Baroque balustrade balcony (authentic for St. Jerome's / Our Lady of Milagres!)
  function addRoundBalcony(parent, x, y, z, r = 0.96) {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    // Semicircular floor slab
    const slab = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 0.88, 0.22, 18, 1, false, -Math.PI / 2, Math.PI),
      creamTrim
    );
    slab.castShadow = true;
    slab.receiveShadow = true;
    b.add(slab);
    // Top coping curved rail
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r - 0.08, 0.075, 8, 18, Math.PI), creamTrim);
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = 0;
    rail.position.y = 0.82;
    b.add(rail);
    // Balusters around arc
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      const bx = Math.cos(a) * (r - 0.08);
      const bz = Math.sin(a) * (r - 0.08);
      addCyl(b, 0.055, 0.068, 0.72, 8, whiteLime, bx, 0.45, bz, false);
    }
    // Lower corbel bell mould
    const corb = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.78, r * 0.32, 0.35, 14, 1, false, -Math.PI / 2, Math.PI),
      whiteLime
    );
    corb.position.y = -0.26;
    b.add(corb);
    parent.add(b);
  }

  // Reusable natural multi-sphere rounded bougainvillea shrub (no jagged dodecahedrons!)
  const bougLeafMat = mat("#2c542b", 0.88, 0.01);
  const bougFlowerMat = mat("#cb2c6f", 0.72, 0.02);
  function addBougainvillea(x, z, scale = 1.0) {
    const g = new THREE.Group();
    const gy = groundHeight(x, z);
    g.position.set(x, gy, z);
    g.scale.setScalar(scale);
    const leafPos = [[0, 0.55, 0, 0.75], [-0.52, 0.45, 0.28, 0.58], [0.55, 0.48, -0.22, 0.62], [0.1, 0.86, 0.14, 0.56]];
    for (const [lx, ly, lz, lr] of leafPos) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(lr, 10, 8), bougLeafMat);
      m.position.set(lx, ly, lz);
      m.scale.set(1.1, 0.82, 1.05);
      m.castShadow = true;
      g.add(m);
    }
    const flPos = [[-0.45, 0.82, 0.48, 0.22], [0.4, 0.94, 0.34, 0.24], [-0.1, 1.24, 0.18, 0.26], [0.58, 0.68, -0.45, 0.21], [-0.58, 0.64, -0.32, 0.2]];
    for (const [fx, fy, fz, fr] of flPos) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(fr, 8, 6), bougFlowerMat);
      f.position.set(fx, fy, fz);
      f.scale.set(1.25, 0.72, 1.15);
      g.add(f);
    }
    root.add(g);
  }

  // Reusable ornate Goan heritage building with real 3D recessed windows, balconies, pilasters & hipped roof
  function buildGoanBuilding(name, x, z, w, h, d, wallHex, shutterHex, title = "", sub = "", rotY = 0, withBalconies = true) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, groundHeight(x, z), z);
    g.rotation.y = rotY;
    const wMat = getWallMat(wallHex);
    const sMat = getShutterMat(shutterHex);

    // Grounded laterite/granite base plinth
    addBox(g, w + 0.28, 0.42, d + 0.28, darkStone, 0, 0.21, 0, false, true);
    // Main stucco mass
    addBox(g, w, h - 0.3, d, wMat, 0, (h + 0.3) / 2, 0, true, true);
    // Corner pilasters
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addBox(g, 0.38, h - 0.2, 0.38, creamTrim, sx * (w / 2 - 0.1), (h + 0.2) / 2, sz * (d / 2 - 0.1), false, true);
      }
    }
    // Moulded horizontal stringcourse cornices
    const floors = h > 7.4 ? 3 : 2;
    const fh = (h - 0.3) / floors;
    for (let fl = 1; fl <= floors; fl++) {
      const cy = 0.3 + fl * fh;
      addBox(g, w + 0.36, 0.22, d + 0.36, creamTrim, 0, cy, 0, true, true);
    }
    // Roof eaves cornice + real ridged hipped Mangalore roof
    const roofH = Math.min(2.8, Math.max(1.8, Math.min(w, d) * 0.26));
    addHipRoof(g, w + 1.1, d + 1.1, roofH, 0, h + 0.08, 0);

    // Ground-floor arched shopfront / doorway bays along front (+Z) with teak mullions
    const groundCols = Math.max(2, Math.floor(w / 3.8));
    for (let i = 0; i < groundCols; i++) {
      const wx = -w / 2 + (i + 0.5) * (w / groundCols);
      addBox(g, 1.95, 2.35, 0.08, shopGlowMat, wx, 1.55, d / 2 + 0.02, false, false);
      addBox(g, 0.08, 2.35, 0.1, teakDoorMat, wx, 1.55, d / 2 + 0.055, false, false);
      addBox(g, 1.95, 0.08, 0.1, teakDoorMat, wx, 2.02, d / 2 + 0.055, false, false);
      addBox(g, 1.95, 0.72, 0.06, teakDoorMat, wx, 0.72, d / 2 + 0.045, false, false);
      const archCap = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.1, 8, 14, Math.PI), creamTrim);
      archCap.position.set(wx, 2.68, d / 2 + 0.05);
      g.add(archCap);
      addBox(g, 0.14, 2.35, 0.14, creamTrim, wx - 1.0, 1.55, d / 2 + 0.05, false, false);
      addBox(g, 0.14, 2.35, 0.14, creamTrim, wx + 1.0, 1.55, d / 2 + 0.05, false, false);
    }

    // Real 3D upper-floor shuttered windows on Front (+Z), Back (-Z), Left (-X), Right (+X)
    const winColsZ = Math.max(2, Math.floor(w / 3.4));
    const winColsX = Math.max(2, Math.floor(d / 3.8));
    for (let fl = 1; fl < floors; fl++) {
      const wy = 0.3 + fl * fh + fh * 0.5;
      for (let i = 0; i < winColsZ; i++) {
        const wx = -w / 2 + (i + 0.5) * (w / winColsZ);
        addWindowUnit(g, wx, wy, d / 2 + 0.01, 0, sMat, 1.04, 1.52, fl === floors - 1, withBalconies && fl === 1 && i % 2 === 0);
        addWindowUnit(g, wx, wy, -d / 2 - 0.01, Math.PI, sMat, 1.04, 1.52, false, false);
      }
      for (let j = 0; j < winColsX; j++) {
        const wz = -d / 2 + (j + 0.5) * (d / winColsX);
        addWindowUnit(g, -w / 2 - 0.01, wy, wz, -Math.PI / 2, sMat, 0.98, 1.48, false, false);
        addWindowUnit(g, w / 2 + 0.01, wy, wz, Math.PI / 2, sMat, 0.98, 1.48, false, false);
      }
    }

    if (title) {
      addSign(g, title, sub, Math.min(w - 1.6, 8.8), 1.12, 0, 3.65, d / 2 + 0.24, 0, "#173138", "#f7dc98");
    }
    root.add(g);
    return g;
  }

  // =========================================================================
  // 1) ROLLING BARDEZ HILLS (Vertex-Colored Multi-Biome Terrain)
  // =========================================================================
  const terrainGeo = new THREE.PlaneGeometry(360, 360, 104, 104);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colArr = new Float32Array(posAttr.count * 3);
  const cValley = new THREE.Color("#607d44");
  const cForest = new THREE.Color("#31542c");
  const cCrest = new THREE.Color("#6e8846");
  const cTmp = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const r = Math.hypot(x, z);
    let y = -0.06;
    if (r > 92) {
      const d = Math.min(1, (r - 92) / 68);
      y = d * d * (
        16
        + 8 * Math.sin(x * 0.032) * Math.cos(z * 0.028)
        + 4.5 * Math.sin((x + z) * 0.055)
        + 2.4 * Math.cos((x - z * 1.2) * 0.09)
      );
    }
    posAttr.setY(i, y);
    const slopeT = Math.min(1, Math.max(0, y / 18));
    cTmp.copy(cValley).lerp(cForest, slopeT * 0.85).lerp(cCrest, Math.max(0, slopeT - 0.55) * 0.65);
    colArr[i * 3] = cTmp.r;
    colArr[i * 3 + 1] = cTmp.g;
    colArr[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(
    terrainGeo,
    mat("#b8c8a2", 0.96, 0.0, { map: tex.grass, vertexColors: true })
  );
  terrain.receiveShadow = true;
  root.add(terrain);

  // Subtle instanced distant tree-canopy puffs along Bardez ridge so hills read forested instead of bare
  const puffGeo = new THREE.SphereGeometry(2.8, 8, 6);
  const puffMat = mat("#2c4c28", 0.94, 0.0);
  const puffCount = 210;
  const puffs = new THREE.InstancedMesh(puffGeo, puffMat, puffCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < puffCount; i++) {
    const a = (i / puffCount) * Math.PI * 2 + (i % 7) * 0.07;
    const rad = 104 + ((i * 19) % 44);
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    const py = groundHeight(px, pz) + 0.25;
    const sc = 0.85 + ((i * 37) % 10) * 0.14;
    dummy.position.set(px, py, pz);
    dummy.scale.set(sc * 1.4, sc * 0.44, sc * 1.4);
    dummy.updateMatrix();
    puffs.setMatrixAt(i, dummy.matrix);
    puffs.setColorAt(i, new THREE.Color().setHSL(0.28 + ((i * 13) % 7) * 0.012, 0.3, 0.19 + ((i * 5) % 4) * 0.025));
  }
  puffs.instanceMatrix.needsUpdate = true;
  if (puffs.instanceColor) puffs.instanceColor.needsUpdate = true;
  root.add(puffs);

  // =========================================================================
  // 2) TOWN PLAZA, ROADS, RAISED KERBED SIDEWALKS & MONSOON PUDDLES
  // =========================================================================
  addBox(root, 168, 0.08, 158, paveMat, 0, -0.03, -8, false, true);
  // Market Road (E-W boulevard)
  addBox(root, 154, 0.09, 13.6, asphaltMat, 0, 0.01, -2.5, false, true);
  // North-South Avenue
  addBox(root, 13.4, 0.09, 92, asphaltMat, 0, 0.012, 16, false, true);
  // KTC Bus Stand apron
  addBox(root, 60, 0.09, 26, asphaltMat, -8, 0.015, 36, false, true);

  // Clean raised kerbed sidewalks along Market Road (north & south)
  const kerbYellow = mat("#e3b53c", 0.76, 0.02);
  for (const [sx, sz, sw] of [
    [-38, -10.8, 42], [38, -10.8, 42],
    [-38, 5.8, 42], [38, 5.8, 42]
  ]) {
    addBox(root, sw, 0.2, 2.8, sidewalkMat, sx, 0.08, sz, false, true);
    addBox(root, sw, 0.14, 0.24, graniteMat, sx, 0.08, sz + (sz < 0 ? 1.4 : -1.4), false, true);
  }
  // Yellow-black painted corner kerb blocks near Gandhi Chowk
  for (const [cx, cz] of [[-17, -9.4], [17, -9.4], [-17, 4.4], [17, 4.4]]) {
    for (let i = -2; i <= 2; i++) {
      addBox(root, 0.9, 0.18, 0.26, i % 2 === 0 ? kerbYellow : darkStone, cx + i * 0.92, 0.09, cz, false, true);
    }
  }

  // Road lane dashes & zebra crossings
  const stripeMat = mat("#f1ebd9", 0.85, 0);
  for (let x = -66; x <= 66; x += 6) {
    if (Math.abs(x) < 15.5) continue;
    addBox(root, 2.9, 0.018, 0.22, stripeMat, x, 0.058, -2.5, false, true);
  }
  for (const [cx, cz, horiz] of [[0, -13.5, false], [0, 12.0, false], [14.6, -2.5, true], [-14.6, -2.5, true]]) {
    for (let k = -2.4; k <= 2.4; k += 0.96) {
      if (horiz) addBox(root, 2.4, 0.02, 0.45, stripeMat, cx, 0.058, cz + k, false, true);
      else addBox(root, 0.45, 0.02, 2.4, stripeMat, cx + k, 0.058, cz, false, true);
    }
  }

  // Sky-reflective Monsoon Puddles (toggled visible in world.js during rain!)
  const puddles = new THREE.Group();
  puddles.name = "MonsoonPuddles";
  puddles.visible = false;
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: "#526a7a",
    roughness: 0.07,
    metalness: 0.22,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
  [
    [-22, -4.6, 5.2, 2.6], [24, -1.2, 6.2, 2.8], [40, -3.5, 4.8, 2.4],
    [-40, -1.0, 5.4, 2.5], [11.5, 8.2, 3.8, 2.8], [-11.5, 7.6, 3.5, 2.4],
    [0, -17.5, 5.6, 2.8], [-18, 32, 7.5, 3.6], [8, 36, 6.2, 3.2]
  ].forEach(([px, pz, pw, pd], i) => {
    const pm = new THREE.Mesh(new THREE.CircleGeometry(1, 20), puddleMat);
    pm.rotation.x = -Math.PI / 2;
    pm.rotation.z = i * 0.7;
    pm.scale.set(pw * 0.5, pd * 0.5, 1);
    pm.position.set(px, 0.068, pz);
    puddles.add(pm);
  });
  root.add(puddles);

  // =========================================================================
  // 3) GANDHI CHOWK Roundabout & Sculpted Bronze Mahatma Gandhi Monument
  // =========================================================================
  const chowk = new THREE.Group();
  chowk.name = "GandhiChowk";
  addCyl(chowk, 13.8, 13.8, 0.09, 56, asphaltMat, 0, 0.015, 0, false);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const kerb = addBox(chowk, 1.58, 0.34, 0.54, i % 2 ? whiteLime : archPaintMat, Math.sin(a) * 7.25, 0.17, Math.cos(a) * 7.25, true, true);
    kerb.rotation.y = a;
  }
  addCyl(chowk, 7.05, 7.25, 0.28, 48, sidewalkMat, 0, 0.14, 0, false);
  addCyl(chowk, 5.85, 6.0, 0.38, 40, mat("#3a6a38", 0.92), 0, 0.32, 0, false);

  // Ornamental wrought-iron perimeter railing around Gandhi garden ring
  const railR = 6.22;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    addCyl(chowk, 0.032, 0.035, 0.92, 6, ironMat, Math.sin(a) * railR, 0.72, Math.cos(a) * railR, false);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), brassMat);
    finial.position.set(Math.sin(a) * railR, 1.19, Math.cos(a) * railR);
    chowk.add(finial);
  }
  for (const ry of [0.56, 1.06]) {
    const rr = new THREE.Mesh(new THREE.TorusGeometry(railR, 0.028, 6, 48), ironMat);
    rr.rotation.x = Math.PI / 2;
    rr.position.y = ry;
    chowk.add(rr);
  }

  // Soft rounded lawn shrubs & floral ring (no jagged dodecahedrons!)
  const marigoldMat = mat("#f49d1a", 0.76);
  const redFlowerMat = mat("#d43e2d", 0.76);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), bougLeafMat);
    bush.position.set(Math.sin(a) * 4.95, 0.54, Math.cos(a) * 4.95);
    bush.scale.set(1.2, 0.65, 1.2);
    chowk.add(bush);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), i % 3 === 0 ? redFlowerMat : marigoldMat);
    fl.position.set(Math.sin(a) * 4.95, 0.72, Math.cos(a) * 4.95);
    chowk.add(fl);
  }

  // Tiered Octagonal Granite & Dressed Stone Pedestal
  addCyl(chowk, 2.85, 3.15, 0.42, 8, graniteMat, 0, 0.58, 0);
  addCyl(chowk, 2.1, 2.3, 0.34, 8, darkStone, 0, 0.96, 0);
  addCyl(chowk, 1.72, 1.95, 1.48, 8, warmPlaster, 0, 1.85, 0);
  addCyl(chowk, 1.98, 1.98, 0.24, 8, graniteMat, 0, 2.68, 0);
  addSign(chowk, "GANDHI CHOWK", "MAPUSA · BARDEZ", 2.08, 0.56, 0, 1.8, 1.92, 0, "#1c242b", "#f4d08a");
  addSign(chowk, "GANDHI CHOWK", "MAPUSA · BARDEZ", 2.08, 0.56, 0, 1.8, -1.92, Math.PI, "#1c242b", "#f4d08a");

  // Refined Sculpted Bronze Mahatma Gandhi Statue (Lathe-draped dhoti, shawl, round glasses, staff)
  const gandhi = new THREE.Group();
  gandhi.position.y = 2.8;
  addCyl(gandhi, 0.82, 0.92, 0.16, 16, bronzeMat, 0, 0.08, 0);
  const dhotiPts = [
    new THREE.Vector2(0.01, 0.16), new THREE.Vector2(0.46, 0.18), new THREE.Vector2(0.42, 0.52),
    new THREE.Vector2(0.32, 0.92), new THREE.Vector2(0.28, 1.24), new THREE.Vector2(0.34, 1.62),
    new THREE.Vector2(0.29, 1.88), new THREE.Vector2(0.14, 1.98), new THREE.Vector2(0.01, 2.02)
  ];
  const gBody = new THREE.Mesh(new THREE.LatheGeometry(dhotiPts, 18), bronzeMat);
  gBody.castShadow = true;
  gandhi.add(gBody);
  const shawl = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 10, 20), bronzeMat);
  shawl.position.set(0, 1.82, 0.02);
  shawl.rotation.set(Math.PI / 2 - 0.18, 0.22, 0);
  gandhi.add(shawl);
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), bronzeMat);
  gHead.position.set(0, 2.24, 0.04);
  gHead.scale.set(0.92, 1.1, 0.98);
  gHead.castShadow = true;
  gandhi.add(gHead);
  for (const sx of [-0.075, 0.075]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 16), brassMat);
    rim.position.set(sx, 2.26, 0.24);
    gandhi.add(rim);
  }
  const armR = addCyl(gandhi, 0.068, 0.058, 0.72, 10, bronzeMat, 0.34, 1.56, 0.22);
  armR.rotation.set(-0.68, 0, -0.25);
  const staff = addCyl(gandhi, 0.022, 0.02, 1.85, 8, bronzeMat, 0.44, 0.95, 0.45);
  staff.rotation.z = -0.04;
  const armL = addCyl(gandhi, 0.068, 0.058, 0.68, 10, bronzeMat, -0.33, 1.48, -0.04);
  armL.rotation.set(0.24, 0, 0.18);
  chowk.add(gandhi);

  // Subtle architectural uplight at Gandhi pedestal for dusk/night hero silhouette
  const chowkLight = new THREE.PointLight("#ffd696", 0, 14, 1.6);
  chowkLight.position.set(0, 4.8, 3.2);
  chowk.add(chowkLight);
  nightLights.push({ light: chowkLight, base: 18 });

  // Refined slatted benches with dark cast-iron armrests
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    const bench = new THREE.Group();
    bench.position.set(Math.sin(a) * 6.55, 0.28, Math.cos(a) * 6.55);
    bench.rotation.y = a;
    for (const zOff of [-0.16, 0, 0.16]) addBox(bench, 1.85, 0.055, 0.12, woodMat, 0, 0.44, zOff);
    for (const yOff of [0.64, 0.8]) addBox(bench, 1.85, 0.11, 0.05, woodMat, 0, yOff, -0.24);
    for (const lx of [-0.76, 0.76]) {
      addBox(bench, 0.07, 0.45, 0.5, ironMat, lx, 0.22, 0);
      addBox(bench, 0.07, 0.26, 0.44, ironMat, lx, 0.56, -0.02);
    }
    chowk.add(bench);
  }
  root.add(chowk);

  // =========================================================================
  // 4) MAPUSA MUNICIPAL MARKET (1960) — TRUE ExtrudeGeometry Twin-Arch Gate & 5 Blocks
  // =========================================================================
  const market = new THREE.Group();
  market.name = "MunicipalMarket";
  addBox(market, 72, 0.14, 58, paveMat, 0, 0.03, -49, false, true);

  // True cutout twin-arch gateway masonry (zero stretched torus seams!)
  const gate = new THREE.Group();
  gate.position.set(0, 0, -20);
  const gateShape = new THREE.Shape();
  gateShape.moveTo(-9.2, 0);
  gateShape.lineTo(9.2, 0);
  gateShape.lineTo(9.2, 7.2);
  gateShape.lineTo(-9.2, 7.2);
  gateShape.closePath();
  for (const ax of [-3.9, 3.9]) {
    const hole = new THREE.Path();
    hole.moveTo(ax - 2.75, 0);
    hole.lineTo(ax - 2.75, 4.1);
    hole.absarc(ax, 4.1, 2.75, Math.PI, 0, true);
    hole.lineTo(ax + 2.75, 0);
    hole.closePath();
    gateShape.holes.push(hole);
  }
  const gateGeo = new THREE.ExtrudeGeometry(gateShape, { depth: 2.35, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  gateGeo.translate(0, 0, -1.175);
  const gateWall = new THREE.Mesh(gateGeo, archPaintMat);
  gateWall.castShadow = true;
  gateWall.receiveShadow = true;
  gate.add(gateWall);

  // Moulded pier bases & cream pilasters flanking the twin arches
  for (const px of [-7.95, 0, 7.95]) {
    addBox(gate, 2.15, 0.55, 2.65, darkStone, px, 0.275, 0, true, true);
    addBox(gate, 1.3, 6.8, 2.58, creamTrim, px, 3.6, 0, false, true);
    addBox(gate, 1.65, 0.28, 2.74, creamTrim, px, 4.1, 0, false, false);
  }
  // Moulded arch keystones & cream intrados trim rings
  for (const ax of [-3.9, 3.9]) {
    for (const sz of [1.22, -1.22]) {
      const trim = new THREE.Mesh(new THREE.TorusGeometry(2.77, 0.14, 8, 28, Math.PI), creamTrim);
      trim.position.set(ax, 4.1, sz);
      gate.add(trim);
    }
    addBox(gate, 0.5, 0.72, 2.58, creamTrim, ax, 6.95, 0, false, false);
  }
  // Stepped 1960 frieze cornice & terracotta jaali breeze screens
  addBox(gate, 19.6, 1.85, 2.75, creamTrim, 0, 8.15, 0);
  addBox(gate, 20.6, 0.42, 3.35, graniteMat, 0, 9.22, 0);
  addHipRoof(gate, 20.8, 3.55, 1.05, 0, 9.42, 0);
  // Central clock turret with high-res Roman dial & brass bezel
  addBox(gate, 5.2, 2.45, 2.85, archPaintMat, 0, 10.65, 0);
  addBox(gate, 5.7, 0.28, 3.25, creamTrim, 0, 11.9, 0);
  addHipRoof(gate, 6.2, 3.65, 1.45, 0, 12.04, 0);
  for (const [cz, ry] of [[1.48, 0], [-1.48, Math.PI]]) {
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.84, 32),
      new THREE.MeshStandardMaterial({ map: tex.clockDial, roughness: 0.35, metalness: 0.08, emissive: "#ffe4a8", emissiveIntensity: 0.16 })
    );
    dial.position.set(0, 10.65, cz);
    dial.rotation.y = ry;
    nightGlowMats.push(dial.material);
    gate.add(dial);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 10, 32), brassMat);
    rim.position.set(0, 10.65, cz);
    rim.rotation.y = ry;
    gate.add(rim);
  }
  addSign(gate, "MAPUSA MUNICIPAL MARKET", "EST. 1960 · BARDEZ · GOA", 14.8, 1.45, 0, 8.12, 1.44, 0, "#19303b", "#f4d28b");
  addSign(gate, "MAPUSA MARKET", "SPICES · FLOWERS · CHORIZO", 14.8, 1.45, 0, 8.12, -1.44, Math.PI, "#19303b", "#f4d28b");
  // Subtle night wash on Market Gate
  const gateLight = new THREE.PointLight("#ffd696", 0, 20, 1.5);
  gateLight.position.set(0, 7.6, 4.4);
  gate.add(gateLight);
  nightLights.push({ light: gateLight, base: 18 });
  market.add(gate);

  // Market Road Legendary Storefront Row (upgraded with real 3D recessed windows & hipped roofs!)
  function buildShopRow(x, z, w, h, d, title, sub, wallCol, awnCol, shutterCol) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    addBox(g, w + 0.2, 0.36, d + 0.2, darkStone, 0, 0.18, 0, false, true);
    addBox(g, w, h - 0.3, d, getWallMat(wallCol), 0, (h + 0.3) / 2, 0, true, true);
    addBox(g, w + 0.3, 0.2, d + 0.3, creamTrim, 0, 3.35, 0, true, true);
    addGableRoof(g, w + 0.5, d + 0.8, 2.0, 0, h, 0, true);
    // Warm shop openings beneath colonnade
    const bays = Math.max(2, Math.floor(w / 3.4));
    for (let i = 0; i < bays; i++) {
      const bx = -w / 2 + (i + 0.5) * (w / bays);
      addBox(g, 2.1, 2.3, 0.08, shopGlowMat, bx, 1.52, d / 2 + 0.02, false, false);
      addBox(g, 0.08, 2.3, 0.1, teakDoorMat, bx, 1.52, d / 2 + 0.055, false, false);
      addBox(g, 2.1, 0.08, 0.1, teakDoorMat, bx, 2.02, d / 2 + 0.055, false, false);
      addBox(g, 2.1, 0.72, 0.06, teakDoorMat, bx, 0.72, d / 2 + 0.045, false, false);
      addBox(g, 0.14, 2.4, 0.14, creamTrim, bx - 1.08, 1.52, d / 2 + 0.04, false, false);
      addBox(g, 0.14, 2.4, 0.14, creamTrim, bx + 1.08, 1.52, d / 2 + 0.04, false, false);
      // Real 3D upper louvered window
      addWindowUnit(g, bx, 4.72, d / 2 + 0.01, 0, getShutterMat(shutterCol), 1.05, 1.38, false, true);
    }
    // Crisp pitched canvas awning + slim pillars
    const awn = addBox(g, w - 0.4, 0.12, 2.15, mat(awnCol, 0.72), 0, 3.05, d / 2 + 0.92);
    awn.rotation.x = 0.24;
    for (const cx of [-w * 0.42, 0, w * 0.42]) {
      addBox(g, 0.32, 0.22, 0.32, darkStone, cx, 0.11, d / 2 + 1.72, false, true);
      addCyl(g, 0.1, 0.115, 2.85, 10, creamTrim, cx, 1.55, d / 2 + 1.72);
    }
    addSign(g, title, sub, w - 1.0, 1.06, 0, 3.68, d / 2 + 0.22, 0, "#173236", "#f7dc9c");
    return g;
  }
  market.add(buildShopRow(-14.2, -16.8, 10.6, 6.2, 6.2, "CAFE S. F. XAVIER", "SHOP 141 · CUTLET-PAO & CHAI", "#ede2cb", "#1b746d", "#1b5852"));
  market.add(buildShopRow(-24.8, -16.8, 9.6, 6.0, 6.2, "SAI SADANAND", "CHAI & BHAJI HOUSE", "#f0e1c4", "#be6128", "#6d3222"));
  market.add(buildShopRow(14.2, -16.8, 10.6, 6.2, 6.2, "MONALISA STORES", "EST. 1975 · PROVISIONS", "#e6ddd0", "#265573", "#1e4257"));
  market.add(buildShopRow(24.8, -16.8, 9.6, 6.0, 6.2, "THE GOLDEN OVEN", "BAKERY & CAKES", "#ecd6c0", "#8e2f29", "#5c261f"));

  // LatheGeometry terracotta matka profile for realistic pottery block
  const matkaGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.18, 0.03), new THREE.Vector2(0.32, 0.24),
    new THREE.Vector2(0.28, 0.44), new THREE.Vector2(0.14, 0.56), new THREE.Vector2(0.19, 0.64), new THREE.Vector2(0.15, 0.66)
  ], 14);

  // 5 Covered Market Blocks (Blocks A–E) with exposed timber trusses & rich wares
  function buildMarketBlock(name, cx, cz, w, d, goodType) {
    const b = new THREE.Group();
    b.name = name;
    b.position.set(cx, 0, cz);
    addBox(b, w, 0.28, d, sidewalkMat, 0, 0.14, 0, false, true);
    const colsX = 3, colsZ = Math.max(3, Math.round(d / 5));
    for (let i = 0; i < colsX; i++) {
      const px = -w / 2 + 0.5 + i * ((w - 1) / (colsX - 1));
      for (let j = 0; j < colsZ; j++) {
        const pz = -d / 2 + 0.8 + j * ((d - 1.6) / (colsZ - 1));
        if (i === 1 && j > 0 && j < colsZ - 1) continue;
        addBox(b, 0.36, 0.3, 0.36, darkStone, px, 0.4, pz, false, true);
        addCyl(b, 0.13, 0.15, 3.3, 10, creamTrim, px, 2.08, pz);
      }
    }
    // Cross-beams & pendant bulbs down corridor
    for (let z = -d / 2 + 3.2; z <= d / 2 - 3.2; z += 5.2) {
      addBox(b, w - 0.8, 0.18, 0.18, woodMat, 0, 3.65, z, false, false);
      const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshStandardMaterial({ color: "#fff0cb", emissive: "#ffb347", emissiveIntensity: 0.25 }));
      pendant.position.set(0, 3.28, z);
      b.add(pendant);
      lampBulbs.push(pendant);
    }
    addGableRoof(b, w + 0.9, d + 0.9, 2.2, 0, 3.76, 0, false);

    const colors = {
      spices: ["#c42a1d", "#e39b14", "#8a291a", "#d95d24"],
      flowers: ["#f5a400", "#ff6b00", "#f7f3df", "#e6397b"],
      chorizo: ["#6d1414", "#8c1d18", "#c24f27", "#4f1612"],
      pottery: ["#b85735", "#c9794c", "#a34729", "#c26d3a"],
      bakery: ["#d8a25e", "#e6c387", "#fff4de", "#b3552d"]
    }[goodType] || ["#c45b38", "#e8a838"];

    for (const side of [-1, 1]) {
      for (let z = -d / 2 + 2.2; z <= d / 2 - 2.2; z += 3.6) {
        const sx = side * (w * 0.30);
        addBox(b, 2.2, 0.72, 2.4, woodMat, sx, 0.64, z);
        const col = colors[Math.abs(Math.round(z + side)) % colors.length];
        if (goodType === "spices") {
          const sack = mat("#9e7d54", 0.94);
          for (const [ox, oz, r, sc] of [[-0.2, -0.5, 0.56, 0.68], [0.3, 0.5, 0.48, 0.56]]) {
            addCyl(b, r * 0.95, r, 0.2, 12, sack, sx + ox, 1.08, z + oz, false);
            const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.88, sc, 12), mat(oz < 0 ? col : colors[(Math.abs(Math.round(z)) + 1) % colors.length], 0.9));
            cone.position.set(sx + ox, 1.18 + sc / 2, z + oz);
            b.add(cone);
          }
        } else if (goodType === "flowers") {
          for (let g = 0; g < 3; g++) {
            const gar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.085, 8, 16, Math.PI), mat(colors[(g + Math.abs(Math.round(z))) % colors.length], 0.72));
            gar.position.set(sx - side * 0.4, 2.6, z - 0.6 + g * 0.6);
            gar.rotation.set(Math.PI, Math.PI / 2, 0);
            b.add(gar);
          }
          addCyl(b, 0.46, 0.35, 0.48, 12, brassMat, sx, 1.24, z);
        } else if (goodType === "chorizo") {
          for (let s = 0; s < 4; s++) {
            const xOff = sx - side * 0.55 + (s % 2) * 0.34;
            const zOff = z - 0.6 + s * 0.42;
            for (let bead = 0; bead < 6; bead++) {
              const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), mat("#6e1414", 0.42));
              bMesh.position.set(xOff, 2.76 - bead * 0.16, zOff);
              b.add(bMesh);
            }
          }
        } else if (goodType === "pottery") {
          for (let p = 0; p < 3; p++) {
            const pot = new THREE.Mesh(matkaGeo, mat(colors[p % colors.length], 0.82));
            pot.position.set(sx + (p - 1) * 0.58, 1.0, z + (p % 2) * 0.4 - 0.2);
            pot.castShadow = true;
            b.add(pot);
          }
        } else {
          addBox(b, 1.5, 0.14, 1.85, mat("#d9a966", 0.82), sx, 1.07, z);
          for (let q = -1; q <= 1; q++) {
            const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat("#b87532", 0.85));
            loaf.scale.set(1.2, 0.62, 0.85);
            loaf.position.set(sx, 1.22, z + q * 0.46);
            b.add(loaf);
          }
        }
      }
    }
    return b;
  }

  market.add(buildMarketBlock("BlockA_Spices", -18, -39, 10.5, 22, "spices"));
  market.add(buildMarketBlock("BlockB_Flowers", 0, -39, 10.5, 22, "flowers"));
  market.add(buildMarketBlock("BlockC_Chorizo", 18, -39, 10.5, 22, "chorizo"));
  market.add(buildMarketBlock("BlockD_Pottery", -14, -63, 18, 12, "pottery"));
  market.add(buildMarketBlock("BlockE_Bakery", 12, -63, 18, 12, "bakery"));
  addSign(market, "PASCOAL BAKERY", "FLOWER SECTION", 5.8, 0.9, 11, 3.6, -56.6, 0, "#5c2718", "#f7dc9c");
  addSign(market, "SIMONIA STORES", "SHOPS 189–190", 5.8, 0.9, -11, 3.6, -56.6, 0, "#1c3844", "#f7dc9c");
  root.add(market);

  // =========================================================================
  // 5) CORNER HERITAGE LANDMARKS (Real 3D Windows, Balconies & Hipped Roofs!)
  // =========================================================================
  buildGoanBuilding("MapusaResidency", 22, -20, 14, 9.2, 10, "#e9c682", "#1e544b", "MAPUSA RESIDENCY", "GANDHI CHOWK · GOA", -0.35);
  buildGoanBuilding("SBI_SirsatBldg", -27, -18, 15, 8.8, 10.5, "#f0e7d4", "#1c4b75", "STATE BANK OF INDIA", "SIRSAT BUILDING", 0.25);
  buildGoanBuilding("HotelVilena", 25, 18, 14, 8.4, 10, "#e2cfb4", "#6b3129", "HOTEL VILENA · CREMEUX", "OPP. OLD MMC", -2.5);
  buildGoanBuilding("HotelSatyaheera", -35, 17, 15, 8.2, 10, "#dcd2c4", "#24544c", "SATYAHEERA · TULSI CAFE", "ANJUNA-CHAPORA RD", 2.45);
  buildGoanBuilding("ComunidadeGhor", 41, -16, 13, 6.8, 9.5, "#efd9b2", "#6b2f26", "COMUNIDADE GHOR", "PARADE START POINT", 0);

  // =========================================================================
  // 6) ST. JEROME'S / OUR LADY OF MILAGRES CHURCH (1594)
  //    Faithful Goan Baroque: 3 storeys, 3 arched doors, 3 windows with
  //    ROUND BALUSTRADE BALCONIES per storey + scrolled gable + REAR DOME & BELL TOWER!
  // =========================================================================
  const church = new THREE.Group();
  church.name = "MilagresChurch";
  church.position.set(70, 0, -2.5);
  church.rotation.y = -Math.PI / 2; // Faces west straight down Market Road!

  // Raised forecourt plinth & sweeping stone staircase
  addBox(church, 26, 0.9, 28, sidewalkMat, 0, 0.45, -1.5, false, true);
  addBox(church, 26.2, 0.16, 28.2, graniteMat, 0, 0.08, -1.5, false, true);
  for (let s = 0; s < 5; s++) {
    addBox(church, 14.8, 0.18, 0.52, mat("#dfd7c9", 0.8), 0, 0.09 + s * 0.18, 12.6 + (4 - s) * 0.52, false, true);
  }
  // Low whitewashed churchyard parapet with ornamental iron railing
  for (const sx of [-12.6, 12.6]) {
    addBox(church, 0.55, 0.72, 27, whiteLime, sx, 1.25, -1.5);
    addBox(church, 0.65, 0.12, 27, creamTrim, sx, 1.66, -1.5, false, false);
  }
  for (const sx of [-9.8, 9.8]) {
    addBox(church, 5.8, 0.72, 0.55, whiteLime, sx, 1.25, 12.2);
    addBox(church, 5.9, 0.12, 0.65, creamTrim, sx, 1.66, 12.2, false, false);
    addBox(church, 5.6, 0.05, 0.05, ironMat, sx, 2.08, 12.2, false, false);
    for (let ix = -2.4; ix <= 2.4; ix += 0.6) addCyl(church, 0.025, 0.025, 0.42, 6, ironMat, sx + ix, 1.88, 12.2, false);
  }

  // Vaulted Main Nave behind facade (with side buttresses & arched clerestory windows)
  addBox(church, 15.2, 12.6, 20.5, whiteLime, 0, 7.2, -3.5, true, true);
  addGableRoof(church, 15.8, 19.2, 4.3, 0, 13.5, -4.1, false, roofMat, whiteLime);
  for (const sz of [-10, -4, 2]) {
    for (const sx of [-7.7, 7.7]) {
      addBox(church, 0.9, 11.4, 1.1, whiteLime, sx, 6.6, sz, true, true);
      addWindowUnit(church, sx > 0 ? 7.62 : -7.62, 8.8, sz + 2.8, sx > 0 ? Math.PI / 2 : -Math.PI / 2, getShutterMat("#1f4e59"), 1.25, 2.5, true, false);
    }
  }

  // Three-Storey Gleaming White Goan Baroque Facade Wall (front at z = 7.4)
  addBox(church, 16.6, 14.4, 1.6, whiteLime, 0, 8.1, 6.7, true, true);
  // 4 projecting dentil cornices dividing 3 storeys + attic
  for (const cy of [5.2, 9.8, 14.3, 15.2]) {
    addBox(church, 17.5, cy === 14.3 ? 0.55 : 0.42, 2.15, creamTrim, 0, cy, 6.75, true, true);
  }
  // Coupled Corinthian-inspired Baroque pilasters framing 3 vertical bays
  for (const px of [-7.6, -6.9, -3.0, -2.35, 2.35, 3.0, 6.9, 7.6]) {
    addBox(church, 0.56, 13.8, 0.55, creamTrim, px, 7.7, 7.52, true, true);
    addBox(church, 0.72, 0.36, 0.68, creamTrim, px, 1.1, 7.52, false, false);
  }

  // STOREY 1: THREE Arched Paneled Teak Doors
  const doorSpecs = [[0, 2.7, 3.6], [-5.0, 1.9, 3.0], [5.0, 1.9, 3.0]];
  doorSpecs.forEach(([dx, dw, dh]) => {
    addBox(church, dw, dh, 0.32, teakDoorMat, dx, 0.9 + dh / 2, 7.44, false, true);
    const lunette = new THREE.Shape();
    lunette.absarc(0, 0, dw / 2, 0, Math.PI, false);
    lunette.closePath();
    const fanGeo = new THREE.ExtrudeGeometry(lunette, { depth: 0.32, bevelEnabled: false, curveSegments: 20 });
    fanGeo.translate(0, 0, -0.16);
    const fan = new THREE.Mesh(fanGeo, teakDoorMat);
    fan.position.set(dx, 0.9 + dh, 7.44);
    church.add(fan);
    // Subtle carved double-door seam & brass handles
    addBox(church, 0.06, dh - 0.1, 0.04, ironMat, dx, 0.9 + dh / 2, 7.62, false, false);
    const archTrim = new THREE.Mesh(new THREE.TorusGeometry(dw / 2 + 0.14, 0.13, 8, 22, Math.PI), creamTrim);
    archTrim.position.set(dx, 0.9 + dh, 7.58);
    church.add(archTrim);
    for (const sx of [-1, 1]) addBox(church, 0.24, dh, 0.28, creamTrim, dx + sx * (dw / 2 + 0.12), 0.9 + dh / 2, 7.56, false, false);
  });

  // STOREY 2 & STOREY 3: THREE Arched Windows with ROUND BALUSTRADE BALCONIES on EACH storey!
  for (const wy of [7.5, 12.0]) {
    for (const wx of [-5.0, 0, 5.0]) {
      const isCenter = wx === 0;
      addWindowUnit(church, wx, wy, 7.52, 0, getShutterMat("#1f4d62"), isCenter ? 1.55 : 1.28, 2.25, true, false);
      addRoundBalcony(church, wx, wy - 1.32, 7.55, isCenter ? 1.15 : 0.96);
    }
  }

  // Ornate Scrolled Baroque Volute Front Gable (Bezier curve!)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-8.2, 0);
  gableShape.bezierCurveTo(-6.2, 0.4, -5.2, 2.6, -3.9, 3.8);
  gableShape.bezierCurveTo(-2.6, 5.1, -1.5, 6.2, 0, 6.8);
  gableShape.bezierCurveTo(1.5, 6.2, 2.6, 5.1, 3.9, 3.8);
  gableShape.bezierCurveTo(5.2, 2.6, 6.2, 0.4, 8.2, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.35, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  gableGeo.translate(0, 0, -0.675);
  const gable = new THREE.Mesh(gableGeo, whiteLime);
  gable.position.set(0, 15.1, 6.75);
  gable.castShadow = true;
  gable.receiveShadow = true;
  church.add(gable);
  // Corner urn finials on Baroque shoulders
  for (const fx of [-7.6, -4.1, 4.1, 7.6]) {
    const fy = Math.abs(fx) > 5 ? 15.6 : 18.6;
    addCyl(church, 0.24, 0.16, 0.95, 10, creamTrim, fx, fy, 6.75, true);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), creamTrim);
    orb.position.set(fx, fy + 0.56, 6.75);
    church.add(orb);
  }
  // Stained-glass Rose Oculus Window inside gable
  const rose = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 32),
    new THREE.MeshStandardMaterial({ map: tex.roseGlass, roughness: 0.24, metalness: 0.15, emissive: "#ffb85c", emissiveIntensity: 0.24 })
  );
  rose.position.set(0, 17.6, 7.54);
  nightGlowMats.push(rose.material);
  church.add(rose);
  const roseRim = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 10, 32), creamTrim);
  roseRim.position.set(0, 17.6, 7.56);
  church.add(roseRim);
  // Gilded Cross crowning gable
  const crossV = addBox(church, 0.26, 2.5, 0.26, brassMat, 0, 22.9, 6.75);
  addBox(church, 1.5, 0.24, 0.24, brassMat, 0, 23.3, 6.75);
  crossV.name = "MilagresCross";

  // GRAND REAR DOME & BELL TOWER (historically authentic behind the nave!)
  const rearTower = new THREE.Group();
  rearTower.position.set(0, 0.9, -11.5);
  addBox(rearTower, 7.2, 16.5, 7.2, whiteLime, 0, 8.25, 0, true, true);
  addBox(rearTower, 7.8, 0.45, 7.8, creamTrim, 0, 16.5, 0, true, true);
  // Arched open belfry storey (4 piers + bronze swinging bell visible from all angles!)
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-2.4, 2.4]) {
      addBox(rearTower, 1.45, 4.8, 1.45, whiteLime, sx, 19.0, sz, true, true);
    }
  }
  addBox(rearTower, 6.8, 0.52, 6.8, creamTrim, 0, 21.5, 0, true, true);
  // Swinging bronze bell inside belfry
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 20.6, 0);
  const bellGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.28, -0.05), new THREE.Vector2(0.45, -0.45),
    new THREE.Vector2(0.68, -1.05), new THREE.Vector2(0.84, -1.25)
  ], 18);
  bellPivot.add(new THREE.Mesh(bellGeo, brassMat));
  rearTower.add(bellPivot);
  animatedBells.push(bellPivot);

  // Octagonal drum + Baroque ogee cupola dome (LatheGeometry) + lantern + cross
  addCyl(rearTower, 3.05, 3.2, 2.3, 8, whiteLime, 0, 22.9, 0, true);
  const cupolaPts = [
    new THREE.Vector2(3.15, 0), new THREE.Vector2(3.12, 0.8), new THREE.Vector2(2.6, 2.0),
    new THREE.Vector2(1.55, 3.1), new THREE.Vector2(0.75, 3.9), new THREE.Vector2(0.45, 4.5)
  ];
  const cupola = new THREE.Mesh(new THREE.LatheGeometry(cupolaPts, 24), whiteLime);
  cupola.position.y = 24.0;
  cupola.castShadow = true;
  rearTower.add(cupola);
  addCyl(rearTower, 0.72, 0.82, 1.15, 8, creamTrim, 0, 29.0, 0, true);
  addBox(rearTower, 0.22, 2.1, 0.22, brassMat, 0, 30.6, 0);
  addBox(rearTower, 1.15, 0.2, 0.2, brassMat, 0, 30.95, 0);
  church.add(rearTower);

  // Subtle architectural floodlight washing the Baroque facade at dusk/night
  const churchLight = new THREE.PointLight("#ffe1ae", 0, 32, 1.4);
  churchLight.position.set(0, 8.8, 15.2);
  church.add(churchLight);
  nightLights.push({ light: churchLight, base: 34 });

  // Clean subtle plaque by main entrance
  addSign(church, "OUR LADY OF MILAGRES", "ST. JEROME’S · EST. 1594", 6.2, 0.92, 0, 5.2, 7.88, 0, "#1c3148", "#f7e1a8");

  // Sacred Churchyard Cross (stepped plinth)
  addBox(church, 2.1, 0.35, 2.1, whiteLime, -7.2, 1.08, 10.6);
  addCyl(church, 0.62, 0.86, 0.85, 8, whiteLime, -7.2, 1.68, 10.6);
  addBox(church, 0.26, 3.2, 0.26, whiteLime, -7.2, 3.6, 10.6);
  addBox(church, 1.5, 0.24, 0.24, whiteLime, -7.2, 4.2, 10.6);

  // Refined Oil-Lamp Votive Shrine (shared Catholic-Hindu devotion)
  const shrine = new THREE.Group();
  shrine.position.set(7.2, 0.9, 10.4);
  addBox(shrine, 1.9, 2.35, 1.55, whiteLime, 0, 1.17, 0);
  addHipRoof(shrine, 2.5, 2.1, 0.82, 0, 2.35, 0);
  addBox(shrine, 1.05, 1.35, 0.35, mat("#2e1f14", 0.65, 0.1, { emissive: "#ff9b38", emissiveIntensity: 0.72 }), 0, 1.25, 0.66);
  addCyl(shrine, 0.18, 0.34, 0.92, 14, brassMat, 0, 0.46, 1.15);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshBasicMaterial({ color: "#ffcb52" }));
  flame.position.set(0, 1.0, 1.15);
  shrine.add(flame);
  lampBulbs.push(flame);
  const shrineLight = new THREE.PointLight("#ffad48", 0, 10, 1.7);
  shrineLight.position.set(0, 1.5, 1.4);
  shrine.add(shrineLight);
  nightLights.push({ light: shrineLight, base: 14 });
  church.add(shrine);
  root.add(church);

  // =========================================================================
  // 7) MARUTI (HANUMAN) TEMPLE HILL (1840s) & SHIVAJI STATUE (West side)
  // =========================================================================
  const maruti = new THREE.Group();
  maruti.name = "MarutiTemple";
  maruti.position.set(-66, 0, -2.5);
  addBox(maruti, 23, 2.2, 25, lateriteMat, 0, 1.1, 0, true, true);
  addBox(maruti, 23.4, 0.24, 25.4, sidewalkMat, 0, 2.22, 0, false, true);
  // Wide stone ceremonial ghat staircase with cheek walls & brass lamp pedestals
  for (let s = 0; s < 10; s++) {
    addBox(maruti, 0.62, 0.22 + s * 0.22, 6.2, mat("#9e624b", 0.85, 0, { bumpMap: tex.lateriteBump, bumpScale: 0.08 }), 11.7 + (9 - s) * 0.6, (0.22 + s * 0.22) / 2, 0);
  }
  for (const sz of [-3.35, 3.35]) {
    addBox(maruti, 6.6, 1.05, 0.52, lateriteMat, 14.3, 0.9, sz);
    addCyl(maruti, 0.16, 0.24, 0.8, 10, brassMat, 17.5, 1.15, sz);
  }

  const templeY = 2.28;
  const saffronMat = mat("#dc6226", 0.72, 0.03, { map: tex.stucco, bumpMap: tex.stuccoBump, bumpScale: 0.03 });
  // Spacious Sabhamandap & Sanctum (saffron & cream Goan-Hindu architecture!)
  addBox(maruti, 12.2, 4.9, 11.2, saffronMat, 0, templeY + 2.45, 0);
  addBox(maruti, 12.8, 0.44, 11.8, creamTrim, 0, templeY + 4.95, 0);
  for (const wz of [-3.2, 3.2]) {
    addWindowUnit(maruti, 6.12, templeY + 2.6, wz, Math.PI / 2, getShutterMat("#6e2c17"), 1.25, 1.85, true, false);
    addWindowUnit(maruti, -6.12, templeY + 2.6, wz, -Math.PI / 2, getShutterMat("#6e2c17"), 1.25, 1.85, true, false);
  }
  // Carved Pillared Entry Porch (facing east toward town)
  addBox(maruti, 4.6, 0.22, 6.4, sidewalkMat, 7.8, templeY + 0.11, 0, false, true);
  for (const pz of [-2.4, 2.4]) {
    addCyl(maruti, 0.22, 0.28, 4.2, 12, creamTrim, 9.4, templeY + 2.2, pz);
    addBox(maruti, 0.72, 0.35, 0.72, brassMat, 9.4, templeY + 4.35, pz, false, false);
  }
  addBox(maruti, 4.8, 0.36, 6.8, creamTrim, 7.8, templeY + 4.5, 0);
  addHipRoof(maruti, 5.4, 7.4, 1.65, 7.8, templeY + 4.68, 0);
  addBox(maruti, 0.3, 3.0, 2.4, teakDoorMat, 6.12, templeY + 1.5, 0);

  // Authentic Paraboloid Goan Shikhara with Urushringa Miniature Turrets & Brass Kalash!
  addHipRoof(maruti, 13.6, 12.6, 2.9, 0, templeY + 5.15, 0);
  addCyl(maruti, 3.3, 3.55, 1.15, 8, creamTrim, 0, templeY + 8.1, 0);
  const shikhPts = [
    new THREE.Vector2(2.8, 0), new THREE.Vector2(2.65, 1.2), new THREE.Vector2(2.2, 2.6),
    new THREE.Vector2(1.45, 3.9), new THREE.Vector2(0.85, 4.7), new THREE.Vector2(0.45, 5.1)
  ];
  const shikhara = new THREE.Mesh(new THREE.LatheGeometry(shikhPts, 16), saffronMat);
  shikhara.position.y = templeY + 8.55;
  shikhara.castShadow = true;
  maruti.add(shikhara);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tur = new THREE.Mesh(new THREE.ConeGeometry(0.46, 2.2, 8), creamTrim);
    tur.position.set(Math.cos(a) * 2.75, templeY + 9.75, Math.sin(a) * 2.75);
    maruti.add(tur);
  }
  const kalash = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 0), new THREE.Vector2(0.32, 0.15), new THREE.Vector2(0.55, 0.55),
    new THREE.Vector2(0.28, 0.95), new THREE.Vector2(0.12, 1.35), new THREE.Vector2(0.02, 1.7)
  ], 16), brassMat);
  kalash.position.y = templeY + 13.5;
  maruti.add(kalash);

  // Iconic Multi-Storey White Octagonal Deepstambh Lamp Tower (Lathe + glowing diya rings!)
  const dp = new THREE.Group();
  dp.position.set(8.6, templeY, 6.2);
  addCyl(dp, 0.92, 1.05, 0.65, 8, lateriteMat, 0, 0.32, 0);
  const dpShaft = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.76, 0.65), new THREE.Vector2(0.68, 2.2), new THREE.Vector2(0.58, 3.8),
    new THREE.Vector2(0.48, 5.2), new THREE.Vector2(0.38, 6.1), new THREE.Vector2(0.18, 6.5)
  ], 8), whiteLime);
  dpShaft.castShadow = true;
  dp.add(dpShaft);
  for (let tier = 0; tier < 5; tier++) {
    const r = 0.86 - tier * 0.08;
    const ty = 1.45 + tier * 1.05;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 8, 8), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ty;
    dp.add(ring);
    for (let k = 0; k < 4; k++) {
      const ka = (k / 4) * Math.PI * 2 + tier * 0.4;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), new THREE.MeshBasicMaterial({ color: "#ffc24b" }));
      dot.position.set(Math.cos(ka) * (r + 0.04), ty + 0.08, Math.sin(ka) * (r + 0.04));
      dp.add(dot);
    }
  }
  maruti.add(dp);
  const marutiLight = new THREE.PointLight("#ffc474", 0, 26, 1.45);
  marutiLight.position.set(10, templeY + 6.5, 4);
  maruti.add(marutiLight);
  nightLights.push({ light: marutiLight, base: 28 });

  // Flowing saffron temple flag (dhwaj)
  addCyl(maruti, 0.06, 0.085, 13.4, 8, darkStone, 6.5, templeY + 6.7, -6.4);
  const flagGeo = new THREE.PlaneGeometry(3.2, 1.45, 8, 2);
  const fp = flagGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const fx = fp.getX(i) + 1.6; // [0..3.2]
    const taper = 1 - fx / 3.4;
    fp.setX(i, fx);
    fp.setY(i, fp.getY(i) * taper);
  }
  flagGeo.computeVertexNormals();
  const flag = new THREE.Mesh(flagGeo, mat("#ff681a", 0.65, 0, { side: THREE.DoubleSide }));
  flag.position.set(6.5, templeY + 12.6, -6.4);
  maruti.add(flag);
  flags.push(flag);
  addSign(maruti, "MARUTI MANDIR", "EST. 1840s · MAPUSA", 5.8, 0.9, 9.9, templeY + 3.8, 0, Math.PI / 2, "#6c1f14", "#f8da95");
  root.add(maruti);

  // Chhatrapati Shivaji Maharaj Statue opposite Maruti Temple
  const shivaji = new THREE.Group();
  shivaji.position.set(-50, 0, 9.2);
  addCyl(shivaji, 2.35, 2.75, 0.45, 8, graniteMat, 0, 0.22, 0);
  addBox(shivaji, 2.5, 2.6, 2.5, lateriteMat, 0, 1.72, 0);
  addBox(shivaji, 2.75, 0.24, 2.75, graniteMat, 0, 3.04, 0);
  // Subtle perimeter iron rail
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    addCyl(shivaji, 0.03, 0.035, 0.85, 6, ironMat, Math.sin(a) * 2.1, 0.85, Math.cos(a) * 2.1, false);
  }
  const sRail = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.025, 6, 32), ironMat);
  sRail.rotation.x = Math.PI / 2;
  sRail.position.y = 1.2;
  shivaji.add(sRail);
  addCyl(shivaji, 0.34, 0.48, 1.25, 12, bronzeMat, 0, 3.78, 0);
  addCyl(shivaji, 0.38, 0.32, 0.96, 12, bronzeMat, 0, 4.72, 0);
  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), bronzeMat);
  sHead.position.set(0, 5.45, 0);
  shivaji.add(sHead);
  addCyl(shivaji, 0.12, 0.32, 0.36, 10, brassMat, 0, 5.7, 0);
  const sword = addBox(shivaji, 0.075, 1.5, 0.04, brassMat, 0.56, 4.95, 0.26);
  sword.rotation.z = -0.34;
  addSign(shivaji, "SHIVAJI CHOWK", "MAPUSA", 2.2, 0.58, 0, 1.65, 1.32, 0, "#5e2214", "#f8d88a");
  root.add(shivaji);

  // =========================================================================
  // 8) KTC BUS STAND & CURVED TAXI / PILOT STAND (Clean Transit Engineering!)
  // =========================================================================
  const ktc = new THREE.Group();
  ktc.name = "KTCBusStand";
  ktc.position.set(-14, 0, 36);
  addBox(ktc, 35, 0.34, 7.6, sidewalkMat, 0, 0.17, 0, false, true);
  // Tactile yellow safety edge strip
  addBox(ktc, 35, 0.04, 0.38, kerbYellow, 0, 0.35, 3.55, false, true);
  // Steel canopy stanchions with base gussets
  for (let px = -14; px <= 14; px += 7) {
    addBox(ktc, 0.65, 0.35, 0.65, graniteMat, px, 0.45, -1.6, false, true);
    addCyl(ktc, 0.18, 0.22, 4.35, 10, ironMat, px, 2.55, -1.6);
    addBox(ktc, 0.16, 0.24, 7.4, ironMat, px, 4.65, 0.2, true, false);
  }
  // Curved arched corrugated steel terminal canopy (ExtrudeGeometry!)
  const ktcCurve = new THREE.Shape();
  ktcCurve.moveTo(-4.4, 0);
  ktcCurve.quadraticCurveTo(0, 1.35, 4.4, 0);
  ktcCurve.lineTo(4.4, -0.22);
  ktcCurve.quadraticCurveTo(0, 1.13, -4.4, -0.22);
  ktcCurve.closePath();
  const ktcRoofGeo = new THREE.ExtrudeGeometry(ktcCurve, { depth: 36.6, bevelEnabled: false, curveSegments: 18 });
  ktcRoofGeo.translate(0, 0, -18.3);
  ktcRoofGeo.rotateY(Math.PI / 2);
  const ktcShell = new THREE.Mesh(ktcRoofGeo, corrRoofMat);
  ktcShell.position.set(0, 4.78, 0.25);
  ktcShell.castShadow = true;
  ktcShell.receiveShadow = true;
  ktc.add(ktcShell);
  addBox(ktc, 36.8, 0.38, 0.26, mat("#f0b963", 0.45, 0.15), 0, 4.82, 4.65);
  // Waiting benches & illuminated timetable display case
  for (const bx of [-10.5, -3.5, 3.5, 10.5]) {
    addBox(ktc, 2.6, 0.08, 0.56, mat("#9ca6ad", 0.38, 0.72), bx, 0.78, -0.4);
    addBox(ktc, 2.6, 0.42, 0.06, mat("#9ca6ad", 0.38, 0.72), bx, 1.02, -0.66);
    addBox(ktc, 0.1, 0.45, 0.48, ironMat, bx - 1.1, 0.55, -0.4);
    addBox(ktc, 0.1, 0.45, 0.48, ironMat, bx + 1.1, 0.55, -0.4);
  }
  addBox(ktc, 3.2, 1.75, 0.18, ironMat, 0, 2.1, -2.1);
  addSign(ktc, "DEPARTURES", "PANAJI · CALANGUTE · ANJUNA", 2.9, 1.4, 0, 2.1, -1.99, 0, "#0f2738", "#ffd46b");
  addSign(ktc, "KTC BUS STAND · MAPUSA", "PANAJI · CALANGUTE · ANJUNA · THIVIM", 12.6, 1.22, 0, 5.75, 4.55, 0, "#14354c", "#f5d79b");
  addSign(ktc, "KTC BUS STAND · MAPUSA", "BARDEZ TRANSPORT HUB", 12.6, 1.22, 0, 5.75, -4.05, Math.PI, "#14354c", "#f5d79b");
  const ktcLight = new THREE.PointLight("#ffebd0", 0, 26, 1.4);
  ktcLight.position.set(0, 4.2, 1.5);
  ktc.add(ktcLight);
  nightLights.push({ light: ktcLight, base: 20 });
  root.add(ktc);

  // Sleek Curved Taxi & Motorcycle Pilot Stand Shelter
  const pilots = new THREE.Group();
  pilots.position.set(-10, 0, 22);
  addBox(pilots, 10.2, 0.22, 3.8, sidewalkMat, 0, 0.11, 0, false, true);
  addBox(pilots, 10.2, 0.04, 0.24, kerbYellow, 0, 0.23, 1.75, false, true);
  for (const sx of [-4.2, 0, 4.2]) {
    addCyl(pilots, 0.085, 0.1, 2.95, 10, ironMat, sx, 1.5, -1.2);
    addBox(pilots, 0.1, 0.12, 3.2, ironMat, sx, 3.0, 0.05, false, false);
  }
  const pShape = new THREE.Shape();
  pShape.moveTo(-2.0, 0);
  pShape.quadraticCurveTo(0, 0.72, 2.0, 0);
  pShape.lineTo(2.0, -0.1);
  pShape.quadraticCurveTo(0, 0.62, -2.0, -0.1);
  pShape.closePath();
  const pRoofGeo = new THREE.ExtrudeGeometry(pShape, { depth: 10.8, bevelEnabled: false, curveSegments: 14 });
  pRoofGeo.translate(0, 0, -5.4);
  pRoofGeo.rotateY(Math.PI / 2);
  const pRoof = new THREE.Mesh(pRoofGeo, mat("#2e4b5f", 0.35, 0.65, { bumpMap: tex.corrBump, bumpScale: 0.04 }));
  pRoof.position.set(0, 3.08, 0.05);
  pRoof.castShadow = true;
  pilots.add(pRoof);
  addSign(pilots, "TAXI & PILOT STAND", "YELLOW-BLACK · BARDEZ", 5.8, 0.78, 0, 3.6, 1.62, 0, "#1e2226", "#f5c542");
  root.add(pilots);

  // =========================================================================
  // 9) BODGESHWAR MAIDAN (Rich Shrine Pavilion & Fairground Courtyard)
  // =========================================================================
  const maidan = new THREE.Group();
  maidan.name = "BodgeshwarMaidan";
  maidan.position.set(36, 0, 42);
  addBox(maidan, 38, 0.1, 34, mat("#a89375", 0.94, 0, { map: tex.paving, bumpMap: tex.pavingBump, bumpScale: 0.03 }), 0, 0.02, 0, false, true);
  // Low dressed stone border edging
  addBox(maidan, 38.6, 0.24, 0.45, graniteMat, 0, 0.12, 17, false, true);
  addBox(maidan, 0.45, 0.24, 34.6, graniteMat, -19, 0.12, 0, false, true);
  addBox(maidan, 0.45, 0.24, 34.6, graniteMat, 19, 0.12, 0, false, true);

  // Ornate White-and-Saffron Shri Dev Bodgeshwar Shrine Pavilion
  const bShrine = new THREE.Group();
  bShrine.position.set(0, 0.05, -11.8);
  addBox(bShrine, 8.8, 0.55, 7.6, lateriteMat, 0, 0.27, 0, false, true);
  addBox(bShrine, 6.8, 4.2, 5.8, whiteLime, 0, 2.65, -0.4);
  for (const cx of [-2.8, 2.8]) addCyl(bShrine, 0.16, 0.19, 3.8, 10, creamTrim, cx, 2.45, 3.0);
  addBox(bShrine, 7.4, 0.36, 7.2, creamTrim, 0, 4.78, 0.2);
  addHipRoof(bShrine, 8.2, 7.8, 2.1, 0, 4.95, 0.2, saffronMat);
  // Mini Goan octagonal shikhara & brass kalash
  addCyl(bShrine, 0.85, 1.55, 1.9, 8, whiteLime, 0, 7.2, -0.2);
  addCyl(bShrine, 0.16, 0.38, 0.88, 10, brassMat, 0, 8.5, -0.2);
  addBox(bShrine, 1.8, 2.5, 0.25, mat("#2e1e12", 0.65, 0.1, { emissive: "#ffaa44", emissiveIntensity: 0.42 }), 0, 1.8, 2.55);
  addSign(bShrine, "DEV BODGESHWAR", "GUARDIAN OF MAPUSA", 5.8, 0.86, 0, 4.1, 2.82, 0, "#7a2c15", "#f8dc99");
  maidan.add(bShrine);
  root.add(maidan);

  // =========================================================================
  // 10) SURROUNDING MAPUSA BUILDINGS (All Upgraded to Real 3D Windows & Hip Roofs!)
  // =========================================================================
  SURROUND_BUILDINGS.forEach((b, idx) => {
    buildGoanBuilding(
      `Surround_${idx}`,
      b.x, b.z,
      b.w, b.h, b.d,
      b.color, b.shutter,
      b.sign || "", "",
      b.sign ? Math.PI : 0,
      b.h > 6.5
    );
  });

  // =========================================================================
  // 11) ORNAMENTAL CAST-IRON STREETLAMPS + Additive Halos & Ground Light Pools
  // =========================================================================
  const lampSpots = [
    [-20, -9.8], [-10.8, -9.8], [10.8, -9.8], [20, -9.8], [34, -9.8], [48, -9.8],
    [-20, 4.8], [-8, 12.2], [8, 12.2], [20, 4.8], [34, 4.8], [48, 4.8],
    [-46, 4.8], [-34, -9.8], [-8, 28], [8, 28]
  ];
  const haloMat = new THREE.SpriteMaterial({
    map: tex.lampHalo,
    color: "#ffd68a",
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: tex.groundPool,
    color: "#ffbe6b",
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const poolMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(7.2, 7.2), poolMat, lampSpots.length);
  poolMesh.rotation.x = 0;

  lampSpots.forEach(([lx, lz], idx) => {
    const pole = new THREE.Group();
    pole.position.set(lx, 0, lz);
    addCyl(pole, 0.14, 0.22, 0.65, 8, ironMat, 0, 0.325, 0);
    addCyl(pole, 0.06, 0.095, 5.1, 8, ironMat, 0, 3.05, 0);
    // Curved gooseneck bracket
    addBox(pole, 0.85, 0.09, 0.09, ironMat, 0.35, 5.45, 0, false, false);
    addCyl(pole, 0.28, 0.16, 0.16, 10, ironMat, 0.72, 5.34, 0, false);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: "#fff3d1",
      emissive: "#ffb84d",
      emissiveIntensity: 0.2,
      roughness: 0.25
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bulbMat);
    bulb.position.set(0.72, 5.16, 0);
    pole.add(bulb);
    lampBulbs.push(bulb);
    // Additive soft radial glow sprite
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.72, 5.16, 0);
    halo.scale.set(3.2, 3.2, 1);
    pole.add(halo);
    lampHalos.push(halo);
    root.add(pole);

    dummy.position.set(lx + 0.72, 0.075, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poolMesh.setMatrixAt(idx, dummy.matrix);
  });
  poolMesh.instanceMatrix.needsUpdate = true;
  root.add(poolMesh);

  // =========================================================================
  // 12) MARGAO360 BRANCHING RAIN TREES, CURVED-LEAFLET PALMS & NATURAL SHRUBS
  //     (Positioned to frame Milagres Church & Market Gate without blocking them!)
  // =========================================================================
  const treeLayer = new THREE.Group();
  treeLayer.name = "MargaoTrees";
  const trees = createMargaoTrees(THREE, treeLayer);
  const palmSpots = [
    [56, 14], [61, -21], [84, -14], [83, 10], [-55, -18], [-78, 13],
    [-44, -29], [36, -34], [32, -62], [-34, -64], [-40, -76], [22, -78],
    [59, 44], [18, 54], [76, -38], [-72, -32]
  ];
  palmSpots.forEach(([x, z], i) => trees.palm(x, z, 10.5 + (i % 4) * 1.6, groundHeight(x, z)));
  [
    [52, 30, 12.6], [-38, 34, 11.8], [21, 29, 10.6], [-15, 16, 8.2],
    [34, -22, 9.8], [-58, 19, 11.2], [78, 22, 11.5]
  ].forEach(([x, z, h], i) => trees.avenueTree(x, z, h, i, groundHeight(x, z)));
  trees.finishDetails();
  root.add(treeLayer);

  addBougainvillea(-46.5, 9.2, 1.0);
  addBougainvillea(-53.5, 9.2, 0.95);
  addBougainvillea(58.5, 9.0, 1.05);
  addBougainvillea(58.5, -14.2, 1.0);
  addBougainvillea(30.5, -14.0, 0.9);
  addBougainvillea(19.5, 30.0, 0.85);

  function setArchPaint(theme) {
    const colors = {
      laterite: "#b45032",
      ochre: "#d49b44",
      cream: "#e7dec9"
    };
    const hex = colors[theme] || colors.laterite;
    paintableArchMats.forEach(m => m.color.set(hex));
  }

  function update(time, nightFactor, rainActive) {
    trees.wind.value = time * (rainActive ? 1.8 : 1.0);
    // Gentle rippled flag flutter
    for (let i = 0; i < flags.length; i++) {
      const f = flags[i];
      f.rotation.y = Math.sin(time * 2.8 + i) * (rainActive ? 0.36 : 0.16);
      const pa = f.geometry.attributes.position;
      for (let k = 0; k < pa.count; k++) {
        const fx = pa.getX(k);
        pa.setZ(k, Math.sin(time * 4.5 - fx * 1.4) * (fx / 3.2) * (rainActive ? 0.28 : 0.14));
      }
      pa.needsUpdate = true;
    }
    const duskGlow = Math.max(0, Math.min(1, nightFactor * 1.25));
    for (const b of lampBulbs) {
      if (b.material.emissiveIntensity !== undefined) {
        b.material.emissiveIntensity = 0.2 + duskGlow * 2.4;
      }
    }
    for (const m of nightGlowMats) {
      if (m === shopGlowMat) m.emissiveIntensity = 0.06 + duskGlow * 0.58;
      else if (m === glassDarkMat) m.emissiveIntensity = 0.02 + duskGlow * 0.55;
      else m.emissiveIntensity = 0.16 + duskGlow * 1.15;
    }
    // Additive halos & ground pools under lamps (brighter on wet monsoon streets!)
    haloMat.opacity = duskGlow * (rainActive ? 0.85 : 0.65);
    poolMat.opacity = duskGlow * (rainActive ? 0.56 : 0.38);
    for (const nl of nightLights) {
      nl.light.intensity = nl.base * duskGlow;
    }
  }

  function ringBells(time, active) {
    for (let i = 0; i < animatedBells.length; i++) {
      animatedBells[i].rotation.x = active ? Math.sin(time * 3.6 + i * 0.4) * 0.45 : Math.sin(time * 0.4) * 0.03;
    }
  }

  return {
    root,
    setArchPaint,
    update,
    ringBells,
    lampSpots,
    asphaltMat,
    paveMat,
    sidewalkMat,
    puddles
  };
}
