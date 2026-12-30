// Loads Margao360's SDF-sculpted festival packs (from base64 .txt so sandboxed proxies allow them,
// with automatic fallback to .bin).
function b64ToBytes(b64) {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function gunzipBytes(bytes) {
  const ds = new DecompressionStream("gzip");
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return await new Response(stream).arrayBuffer();
}

export function readSculptures(THREE, buffer, materials) {
  const size = new DataView(buffer).getUint32(0, true);
  const out = {};
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  let at = 4 + size;
  for (const part of head) {
    const joint = new THREE.Group();
    joint.name = part.name;
    joint.position.fromArray(part.pivot);
    for (const [finish, nv, nt, low, step] of part.mesh) {
      const steps = count => {
        const lo = new Uint8Array(buffer, at, count);
        const hi = new Uint8Array(buffer, at + count, count);
        const a = new Int32Array(count);
        at += count * 2;
        for (let i = 0; i < count; i++) {
          const v = lo[i] | (hi[i] << 8);
          a[i] = v & 1 ? -((v + 1) >> 1) : v >> 1;
        }
        return a;
      };
      const p = steps(nv * 3);
      const t = steps(nt * 3);
      const tri = new Uint16Array(nt * 3);
      const n = new Uint8Array(buffer, at, nv * 3);
      at += nv * 3;
      const c = new Uint8Array(buffer, at, nv * 3);
      at += nv * 3;
      const position = new Float32Array(nv * 3);
      const normal = new Int8Array(nv * 4);
      const colour = new Uint16Array(nv * 4);
      for (let axis = 0; axis < 3; axis++) {
        for (let i = 0, k = axis * nv, a = 0, b = 0, d = 0; i < nv; i++, k++) {
          a += p[k];
          b = (b + n[k]) & 255;
          d = (d + c[k]) & 255;
          position[i * 3 + axis] = low[axis] + a * step;
          normal[i * 4 + axis] = b;
          colour[i * 4 + axis] = Math.min(65535, Math.round(d * d * 1.00784));
        }
      }
      for (let i = 0, a = 0; i < t.length; i++) tri[i] = a += t[i];
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
      geometry.setAttribute("color", new THREE.BufferAttribute(colour, 4, true));
      geometry.setIndex(new THREE.BufferAttribute(tri, 1));
      const mesh = new THREE.Mesh(geometry, materials[finish] || materials.paint);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      joint.add(mesh);
    }
    out[part.name] = joint;
    if (part.parent && out[part.parent]) {
      const up = out[part.parent];
      joint.position.sub(up.userData.pivot);
      up.add(joint);
      joint.userData.pivot = up.userData.pivot.clone().add(joint.position);
    } else {
      joint.userData.pivot = joint.position.clone();
    }
  }
  return out;
}

export function createSculptureLibrary(THREE) {
  const materials = {
    paint: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.06
    }),
    gold: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.30,
      metalness: 0.72
    }),
    glow: new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: new THREE.Color("#ff8e2b"),
      emissiveIntensity: 0.68,
      roughness: 0.45,
      metalness: 0.05
    })
  };
  const cache = new Map();

  async function loadPack(name) {
    if (!cache.has(name)) {
      cache.set(name, (async () => {
        const resTxt = await fetch(`assets/sculptures/${name}.txt`);
        let buf;
        if (resTxt.ok) {
          const rawBytes = b64ToBytes(await resTxt.text());
          buf = await gunzipBytes(rawBytes);
        } else {
          const resBin = await fetch(`assets/sculptures/${name}.bin`);
          if (!resBin.ok) throw new Error(`Failed loading ${name} pack`);
          buf = await gunzipBytes(new Uint8Array(await resBin.arrayBuffer()));
        }
        return readSculptures(THREE, buf, materials);
      })());
    }
    return cache.get(name);
  }

  return { loadPack, materials };
}
