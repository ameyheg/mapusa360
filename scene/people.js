import { WALK_NODES, findRoute, groundHeight } from "./mapusa-data.js";

// Uses Margao360's REAL articulated actor/resident rig (scene/margao-art.js):
// CC0 MakeHuman HM08 sculpted heads with complexions, hairstyles, eyebrows, glasses,
// 24+ sculpted outfits/saris/tunics/office wear, stridePose gait, and monsoon umbrellas!
export function createPeopleManager(THREE, root, tex, art) {
  const residents = [];
  const data = window.MapusaResidents || [];

  data.forEach((r, idx) => {
    const holder = new THREE.Group();
    holder.name = `Resident_${r.id}`;

    // Soft grounded contact shadow
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: tex.shadowBlob, transparent: true, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.025;
    holder.add(sh);

    // Build authentic Margao360 resident rig with unique cast profile & outfit index
    const fig = art.actor(holder, idx % 24, "", idx);
    fig.root.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // Attach Margao360 monsoon umbrella directly to the rig
    art.addUmbrella(fig, idx, idx % 2);
    if (fig.parasol) fig.parasol.visible = false;

    const startNode = r.route[0] || r.work;
    const [sx, sz] = WALK_NODES[startNode] || [0, -12];
    const jitterX = Math.sin(idx * 2.1) * 1.1;
    const jitterZ = Math.cos(idx * 1.7) * 1.1;
    holder.position.set(sx + jitterX, groundHeight(sx, sz), sz + jitterZ);
    root.add(holder);

    residents.push({
      info: r,
      group: holder,
      fig,
      routeIdx: 0,
      path: findRoute(startNode, r.route[1 % r.route.length] || startNode),
      pathStep: 0,
      waitTimer: (idx % 4) * 0.9,
      speed: 1.32 + (idx % 5) * 0.14,
      distance: idx * 0.7,
      phase: idx * 0.9,
      jitter: [jitterX, jitterZ]
    });
  });

  function update(dt, time, rainActive, focusedId) {
    for (const p of residents) {
      if (p.fig.parasol) p.fig.parasol.visible = rainActive;
      const isFocused = p.info.id === focusedId;

      if (p.waitTimer > 0 && !isFocused) {
        p.waitTimer -= dt;
        art.stridePose(p.fig, p.distance, p.phase, 0);
        if (rainActive) art.holdUmbrella(p.fig);
        continue;
      }

      const targetNode = p.path[p.pathStep];
      const [nx, nz] = WALK_NODES[targetNode] || [0, -12];
      const tx = nx + p.jitter[0] * 0.65;
      const tz = nz + p.jitter[1] * 0.65;
      const dx = tx - p.group.position.x;
      const dz = tz - p.group.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.45) {
        p.pathStep++;
        if (p.pathStep >= p.path.length) {
          const curNode = p.path[p.path.length - 1];
          p.routeIdx = (p.routeIdx + 1) % p.info.route.length;
          const nextNode = p.info.route[p.routeIdx];
          p.path = findRoute(curNode, nextNode);
          p.pathStep = 0;
          p.waitTimer = 1.6 + ((p.phase * 10) % 2.4);
        }
      } else {
        const move = Math.min(dist, p.speed * dt);
        p.group.position.x += (dx / dist) * move;
        p.group.position.z += (dz / dist) * move;
        p.group.position.y = groundHeight(p.group.position.x, p.group.position.z);
        p.group.rotation.y = Math.atan2(dx, dz);
        p.distance += move / (1.16 * (p.fig.root.scale.y || 1));
        art.stridePose(p.fig, p.distance, p.phase, 1);
        if (rainActive) art.holdUmbrella(p.fig);
      }
    }
  }

  function findNearest(x, z, maxDist = 5.5) {
    let best = null, bd = maxDist;
    for (const p of residents) {
      const d = Math.hypot(p.group.position.x - x, p.group.position.z - z);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  function getById(id) {
    return residents.find(p => p.info.id === id) || null;
  }

  function getSnapshot() {
    return residents.map(p => ({
      id: p.info.id,
      name: p.info.name,
      role: p.info.role,
      color: p.info.color,
      x: p.group.position.x,
      z: p.group.position.z
    }));
  }

  return { residents, update, findNearest, getById, getSnapshot };
}
