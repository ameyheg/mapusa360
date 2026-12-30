// Procedural Atmospheric Sky Dome (Rayleigh/Mie gradient, drifting clouds, sun halo, stars & moon)
// plus live PMREMGenerator environment cubemap so glass, chrome, bronze & wet asphalt reflect the sky.
export function createSkyAndEnv(THREE, scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const uniforms = {
    uZenith: { value: new THREE.Color("#2b6ba8") },
    uMid: { value: new THREE.Color("#73add6") },
    uHorizon: { value: new THREE.Color("#dce8f0") },
    uGround: { value: new THREE.Color("#5b5349") },
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.5).normalize() },
    uSunColor: { value: new THREE.Color("#fff3d1") },
    uNight: { value: 0.0 },
    uCloudCover: { value: 0.42 },
    uTime: { value: 0.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uHorizon, uGround, uSunDir, uSunColor;
      uniform float uNight, uCloudCover, uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.03 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.18, 0.92, h);
          col = mix(uHorizon, uMid, t1);
          col = mix(col, uZenith, t2);
        } else {
          col = mix(uHorizon, uGround, smoothstep(0.0, -0.25, h));
        }

        // Solar Mie glow & disc
        float sunAmt = max(0.0, dot(d, normalize(uSunDir)));
        col += uSunColor * (pow(sunAmt, 8.0) * 0.26 + pow(sunAmt, 42.0) * 0.48) * (1.0 - uNight * 0.88);
        col += uSunColor * smoothstep(0.9985, 0.9996, sunAmt) * 2.2 * (1.0 - uNight * 0.9);

        // Soft drifting coastal Goan cumulus clouds
        if (h > 0.03) {
          vec2 uv = d.xz / (h + 0.19) * 1.45 + vec2(uTime * 0.008, uTime * 0.003);
          float cl = fbm(uv);
          float mask = smoothstep(0.46 - uCloudCover * 0.14, 0.78, cl) * smoothstep(0.03, 0.22, h);
          vec3 cloudLit = mix(vec3(0.96, 0.96, 0.99), uSunColor, 0.35 + 0.45 * pow(sunAmt, 3.0));
          cloudLit = mix(cloudLit, vec3(0.16, 0.22, 0.32), uNight * 0.85);
          vec3 cloudShade = mix(uMid * 0.85, vec3(0.11, 0.15, 0.24), uNight * 0.82);
          float light = fbm(uv + normalize(uSunDir.xz + vec2(0.001)) * 0.12);
          vec3 cCol = mix(cloudShade, cloudLit, smoothstep(0.35, 0.75, 1.0 - (light - cl) * 2.0));
          col = mix(col, cCol, mask * (0.62 + uCloudCover * 0.22));
        }

        // Crisp starfield at night
        if (uNight > 0.15 && h > 0.06) {
          vec2 sp = floor(d.xz / (h + 0.35) * 190.0);
          float st = hash(sp);
          if (st > 0.993) {
            float tw = 0.65 + 0.35 * sin(uTime * 2.5 + st * 900.0);
            col += vec3(0.85, 0.91, 1.0) * tw * uNight * smoothstep(0.06, 0.3, h);
          }
        }

        // Subtle crescent/full moon disc at night
        if (uNight > 0.12) {
          vec3 moonDir = normalize(vec3(-0.55, 0.62, 0.56));
          float mAmt = max(0.0, dot(d, moonDir));
          col += vec3(0.82, 0.89, 1.0) * (pow(mAmt, 24.0) * 0.14 + smoothstep(0.9982, 0.9994, mAmt) * 0.95) * uNight;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(290, 32, 20), skyMat);
  dome.name = "AtmosphericSkyDome";
  scene.add(dome);

  // Separate miniature sky scene for fast PMREM environment reflections
  const envScene = new THREE.Scene();
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), skyMat);
  envScene.add(envDome);
  let lastEnvKey = "";
  let envRT = null;

  function refreshEnv(key) {
    if (key === lastEnvKey) return;
    lastEnvKey = key;
    if (envRT) envRT.dispose();
    envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
  }

  function update(hour, rain, time, sunPosVec) {
    const h = ((hour % 24) + 24) % 24;
    const smooth = THREE.MathUtils.smoothstep;
    const u = Math.abs(h - 12.5);
    const day = 1 - smooth(u, 5.1, 6.9);
    const night = smooth(u, 5.0, 6.6);
    const gold = smooth(u, 3.0, 5.2) * (1 - smooth(u, 5.4, 6.8)) * (rain ? 0.25 : 1.0);
    const dusk = smooth(u, 4.9, 5.9) * (1 - smooth(u, 6.0, 7.2)) * (rain ? 0.3 : 1.0);

    uniforms.uZenith.value.set("#0b1326")
      .lerp(new THREE.Color(rain ? "#536575" : "#2f70ad"), day)
      .lerp(new THREE.Color("#494473"), dusk * 0.65);
    uniforms.uMid.value.set("#18253e")
      .lerp(new THREE.Color(rain ? "#788996" : "#7cb4d9"), day)
      .lerp(new THREE.Color("#c97e6e"), gold * 0.6 + dusk * 0.45);
    uniforms.uHorizon.value.set("#1b283b")
      .lerp(new THREE.Color(rain ? "#9ca7b0" : "#e3e8e6"), day)
      .lerp(new THREE.Color("#ffbe82"), gold * 0.92)
      .lerp(new THREE.Color("#c47c8e"), dusk * 0.55);
    uniforms.uGround.value.set("#1b1a1d").lerp(new THREE.Color("#736352"), day);
    uniforms.uSunColor.value.set("#ffe6b8").lerp(new THREE.Color("#ff9d52"), gold * 0.85);
    uniforms.uSunDir.value.copy(sunPosVec).normalize();
    uniforms.uNight.value = night;
    uniforms.uCloudCover.value = rain ? 0.88 : 0.38;
    uniforms.uTime.value = time;

    // Refresh environment cubemap smoothly whenever lighting bucket shifts
    const bucket = `${Math.round(h * 2)}|${rain ? 1 : 0}`;
    refreshEnv(bucket);

    return { day, night, gold, dusk, horizonColor: uniforms.uHorizon.value.clone() };
  }

  return { update, dome };
}
