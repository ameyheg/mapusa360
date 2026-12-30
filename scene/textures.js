// Multi-channel procedural PBR Canvas textures (albedo + bump + roughness) for photorealistic-style Mapusa surfaces.
export function createTextures(THREE) {
  function makeCanvas(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    return c;
  }

  function toTex(canvas, rx = 1, ry = 1, srgb = true, clamp = false) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // 1) Weathered Goan Asphalt (Albedo + Bump + Roughness)
  const asphaltBase = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(101);
    ctx.fillStyle = "#52575e";
    ctx.fillRect(0, 0, w, h);
    // Broad tonal wear blotches
    for (let i = 0; i < 65; i++) {
      const gx = r() * w, gy = r() * h, gr = 30 + r() * 75;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      const dark = r() > 0.48;
      g.addColorStop(0, dark ? "rgba(38,42,46,0.22)" : "rgba(110,114,120,0.16)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // Fine aggregate mineral grain
    for (let i = 0; i < 24000; i++) {
      const v = 58 + Math.floor(r() * 58);
      const warm = r() > 0.8 ? 8 : 0;
      ctx.fillStyle = `rgb(${v + warm},${v + 1},${v + 3})`;
      ctx.fillRect(r() * w, r() * h, 1.2 + r() * 1.8, 1.2 + r() * 1.8);
    }
    // Subtle hairline tar seams
    ctx.strokeStyle = "rgba(30,32,36,0.28)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      let px = r() * w, py = r() * h;
      ctx.moveTo(px, py);
      for (let s = 0; s < 5; s++) { px += (r() - 0.5) * 48; py += r() * 30; ctx.lineTo(px, py); }
      ctx.stroke();
    }
  });
  const asphaltBumpC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(102);
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 80 + Math.floor(r() * 110);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
  });
  const asphalt = toTex(asphaltBase, 9, 9, true);
  const asphaltBump = toTex(asphaltBumpC, 9, 9, false);

  // 2) Warm Goan Courtyard Stone Pavers (Albedo + Bump)
  const pavingAlbedoC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(202);
    ctx.fillStyle = "#5c4d41"; // recessed mortar
    ctx.fillRect(0, 0, w, h);
    const bw = 64, bh = 32;
    for (let y = 0; y < h; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < w + bw; x += bw) {
        const v = r();
        const rr = Math.floor(164 + v * 40);
        const gg = Math.floor(142 + v * 32);
        const bb = Math.floor(120 + v * 28);
        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        ctx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
        // Subtle inner stone bevel highlight
        ctx.fillStyle = "rgba(255,248,234,0.16)";
        ctx.fillRect(x + off + 3, y + 3, bw - 6, 3);
        ctx.fillStyle = "rgba(40,30,22,0.15)";
        ctx.fillRect(x + off + 3, y + bh - 5, bw - 6, 3);
      }
    }
    // Fine speckle weathering
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = r() > 0.5 ? "rgba(50,40,32,0.12)" : "rgba(255,246,232,0.10)";
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  const pavingBumpC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#2b2b2b";
    ctx.fillRect(0, 0, w, h);
    const bw = 64, bh = 32;
    for (let y = 0; y < h; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < w + bw; x += bw) {
        ctx.fillStyle = "#d8d8d8";
        ctx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
      }
    }
  });
  const paving = toTex(pavingAlbedoC, 12, 12, true);
  const pavingBump = toTex(pavingBumpC, 12, 12, false);

  // 3) Sidewalk Concrete Interlock Tiles
  const sidewalkC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(222);
    ctx.fillStyle = "#6e685f";
    ctx.fillRect(0, 0, w, h);
    const s = 64;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        const v = Math.floor(172 + r() * 28);
        ctx.fillStyle = `rgb(${v + 4},${v},${v - 8})`;
        ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      }
    }
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = r() > 0.5 ? "rgba(40,36,32,0.1)" : "rgba(255,252,245,0.1)";
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  const sidewalk = toTex(sidewalkC, 10, 10, true);

  // 4) Authentic Mangalore Terracotta Clay Roof Tiles (Albedo + Bump)
  const roofAlbedoC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(303);
    ctx.fillStyle = "#5c2416";
    ctx.fillRect(0, 0, w, h);
    const cols = 16, rows = 14;
    const cw = w / cols, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const v = r();
        const aged = r() > 0.84 ? 1 : 0; // occasional monsoon-aged tile
        const cr = Math.floor((aged ? 112 : 156) + v * 46);
        const cg = Math.floor((aged ? 54 : 58) + v * 28);
        const cb = Math.floor((aged ? 34 : 36) + v * 16);
        const g = ctx.createLinearGradient(i * cw, j * rh, (i + 1) * cw, j * rh);
        g.addColorStop(0.0, `rgb(${cr - 38},${cg - 20},${cb - 12})`);
        g.addColorStop(0.28, `rgb(${cr + 8},${cg + 5},${cb + 2})`);
        g.addColorStop(0.55, `rgb(${cr + 24},${cg + 14},${cb + 8})`);
        g.addColorStop(1.0, `rgb(${cr - 44},${cg - 22},${cb - 14})`);
        ctx.fillStyle = g;
        ctx.fillRect(i * cw, j * rh, cw, rh - 1.5);
        // Subtle moss tint at lip edge
        if (aged) {
          ctx.fillStyle = "rgba(42,60,30,0.22)";
          ctx.fillRect(i * cw + 2, (j + 1) * rh - 10, cw - 4, 8);
        }
      }
      ctx.fillStyle = "rgba(28,10,6,0.58)";
      ctx.fillRect(0, (j + 1) * rh - 3.5, w, 3.5);
    }
  });
  const roofBumpC = makeCanvas(512, 512, (ctx, w, h) => {
    const cols = 16, rows = 14;
    const cw = w / cols, rh = h / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const g = ctx.createLinearGradient(i * cw, j * rh, (i + 1) * cw, j * rh);
        g.addColorStop(0, "#242424");
        g.addColorStop(0.5, "#efefef");
        g.addColorStop(1, "#242424");
        ctx.fillStyle = g;
        ctx.fillRect(i * cw, j * rh, cw, rh - 2);
      }
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, (j + 1) * rh - 3, w, 3);
    }
  });
  const roofTile = toTex(roofAlbedoC, 3, 2, true);
  const roofBump = toTex(roofBumpC, 3, 2, false);

  // 5) Goan Porous Laterite Stone (Chira) — Albedo + Bump
  const lateriteC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(404);
    ctx.fillStyle = "#4d231a";
    ctx.fillRect(0, 0, w, h);
    const bw = 96, bh = 48;
    for (let y = 0; y < h; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < w + bw; x += bw) {
        const v = r();
        ctx.fillStyle = `rgb(${142 + Math.floor(v * 38)},${64 + Math.floor(v * 20)},${44 + Math.floor(v * 14)})`;
        ctx.fillRect(x + off + 3, y + 3, bw - 6, bh - 6);
        for (let p = 0; p < 34; p++) {
          ctx.fillStyle = `rgba(52,16,10,${0.25 + r() * 0.35})`;
          ctx.fillRect(x + off + 5 + r() * (bw - 12), y + 5 + r() * (bh - 12), 2 + r() * 5, 2 + r() * 3.5);
        }
      }
    }
  });
  const lateriteBumpC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(405);
    ctx.fillStyle = "#303030";
    ctx.fillRect(0, 0, w, h);
    const bw = 96, bh = 48;
    for (let y = 0; y < h; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < w + bw; x += bw) {
        ctx.fillStyle = "#d0d0d0";
        ctx.fillRect(x + off + 3, y + 3, bw - 6, bh - 6);
        for (let p = 0; p < 28; p++) {
          ctx.fillStyle = "#484848";
          ctx.fillRect(x + off + 5 + r() * (bw - 12), y + 5 + r() * (bh - 12), 2 + r() * 4, 2 + r() * 3);
        }
      }
    }
  });
  const laterite = toTex(lateriteC, 3, 2, true);
  const lateriteBump = toTex(lateriteBumpC, 3, 2, false);

  // 6) Weathered Goan Lime-Plaster Stucco (Albedo + Bump)
  const stuccoC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(505);
    ctx.fillStyle = "#f2ecdf";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 85; i++) {
      const gx = r() * w, gy = r() * h, gr = 28 + r() * 88;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      const a = 0.045 + r() * 0.045;
      g.addColorStop(0, r() > 0.45 ? `rgba(115,92,68,${a})` : `rgba(255,252,244,${a})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // Gentle rain-darkened patina band along bottom
    const bot = ctx.createLinearGradient(0, h * 0.72, 0, h);
    bot.addColorStop(0, "rgba(68,54,42,0)");
    bot.addColorStop(1, "rgba(68,54,42,0.16)");
    ctx.fillStyle = bot;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  });
  const stuccoBumpC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(506);
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) {
      const v = 104 + Math.floor(r() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  const stucco = toTex(stuccoC, 2, 2, true);
  const stuccoBump = toTex(stuccoBumpC, 2, 2, false);

  // 7) Lush Mottled Bardez Grass & Hillside
  const grassC = makeCanvas(512, 512, (ctx, w, h) => {
    const r = rng(606);
    ctx.fillStyle = "#4d6f3c";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const gx = r() * w, gy = r() * h, gr = 20 + r() * 68;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      const t = r();
      g.addColorStop(0, t > 0.65 ? "rgba(116,138,62,0.28)" : t > 0.3 ? "rgba(42,74,34,0.3)" : "rgba(130,90,56,0.16)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(${56 + Math.floor(r() * 44)},${88 + Math.floor(r() * 52)},${38 + Math.floor(r() * 28)},0.55)`;
      ctx.fillRect(r() * w, r() * h, 2 + r() * 3, 3 + r() * 5);
    }
  });
  const grass = toTex(grassC, 18, 18, true);

  // 8) Louvered Shutter Texture (realistic wooden slats)
  const louverC = makeCanvas(128, 256, (ctx, w, h) => {
    ctx.fillStyle = "#f0ede6";
    ctx.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 10; y += 9) {
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.fillRect(8, y, w - 16, 3.5);
      ctx.fillStyle = "rgba(255,255,255,0.20)";
      ctx.fillRect(8, y + 3.5, w - 16, 2);
    }
  });
  const louverBump = toTex(louverC, 1, 1, false);

  // 9) Corrugated Metal Sheet (for KTC canopy & sheds)
  const corrC = makeCanvas(256, 256, (ctx, w, h) => {
    for (let x = 0; x < w; x++) {
      const s = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 32);
      const v = Math.floor(155 + s * 80);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, h);
    }
  });
  const corrBump = toTex(corrC, 6, 1, false);

  // 10) Crisp High-Res Hand-Painted Signboards (1024×256)
  function signTexture(title, subtitle = "", bg = "#163532", ink = "#f6d899", border = "#d8a85b") {
    const c = makeCanvas(1024, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, bg);
      g.addColorStop(1, "#0d1a20");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 9;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(28, 28, w - 56, h - 56);
      // Corner brass rosettes
      for (const [rx, ry] of [[38, 38], [w - 38, 38], [38, h - 38], [w - 38, h - 38]]) {
        ctx.fillStyle = border;
        ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = ink;
      if (subtitle) {
        ctx.font = "bold 76px Georgia, serif";
        ctx.fillText(title, w / 2, 102, w - 92);
        ctx.shadowBlur = 4;
        ctx.font = "600 36px system-ui, sans-serif";
        ctx.fillStyle = "#efe9dc";
        ctx.fillText(subtitle, w / 2, 178, w - 108);
      } else {
        ctx.font = "bold 88px Georgia, serif";
        ctx.fillText(title, w / 2, 130, w - 92);
      }
    });
    return toTex(c, 1, 1, true, true);
  }

  // 11) Clock Face (Roman-style crisp dial)
  const clockDial = toTex(makeCanvas(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.45;
    const g = ctx.createRadialGradient(cx, cy - 18, 12, cx, cy, r);
    g.addColorStop(0, "#fffdf6");
    g.addColorStop(1, "#e5dac1");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#3c3224";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = "#9b7a44";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      ctx.strokeStyle = "#262018";
      ctx.lineWidth = major ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - (major ? 26 : 16)), cy + Math.sin(a) * (r - (major ? 26 : 16)));
      ctx.lineTo(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10));
      ctx.stroke();
    }
    // Hands ~10:10 aesthetic
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1f1b16";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 46, cy - 28); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 58, cy - 42); ctx.stroke();
    ctx.fillStyle = "#b58b3a";
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  }), 1, 1, true, true);

  // 12) Stained-glass Rose Window (for Milagres Church oculus)
  const roseGlass = toTex(makeCanvas(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2, r = w * 0.48;
    ctx.fillStyle = "#142235";
    ctx.fillRect(0, 0, w, h);
    const cols = ["#2b6fb3", "#d64545", "#f0b942", "#2e968c"];
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#e8e0cf"; ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.fillStyle = "#ffe596";
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e8e0cf"; ctx.lineWidth = 6; ctx.stroke();
  }), 1, 1, true, true);

  // 13) Soft radial shadow blob & additive streetlamp glow halo
  const shadowBlob = toTex(makeCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(10,14,16,0.58)");
    g.addColorStop(0.55, "rgba(10,14,16,0.26)");
    g.addColorStop(1, "rgba(10,14,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }), 1, 1, false, true);

  const lampHalo = toTex(makeCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, "rgba(255,248,214,1)");
    g.addColorStop(0.18, "rgba(255,210,142,0.52)");
    g.addColorStop(0.45, "rgba(252,162,74,0.18)");
    g.addColorStop(1.0, "rgba(252,162,74,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }), 1, 1, true, true);

  const groundPool = toTex(makeCanvas(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, "rgba(255,222,164,0.9)");
    g.addColorStop(0.32, "rgba(255,186,104,0.52)");
    g.addColorStop(0.68, "rgba(245,148,72,0.16)");
    g.addColorStop(1.0, "rgba(245,148,72,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }), 1, 1, true, true);

  return {
    asphalt, asphaltBump,
    paving, pavingBump,
    sidewalk,
    roofTile, roofBump,
    laterite, lateriteBump,
    stucco, stuccoBump,
    grass,
    louverBump,
    corrBump,
    signTexture,
    clockDial,
    roseGlass,
    shadowBlob,
    lampHalo,
    groundPool
  };
}
