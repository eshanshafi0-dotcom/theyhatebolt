(() => {
  "use strict";

  const canvas = document.getElementById("space");
  const ctx = canvas.getContext("2d", { alpha: false });
  const TAU = Math.PI * 2;

  let W = 0, H = 0, DPR = 1, stars = [];
  let start = performance.now();

  const codeLines = [
    "01010110 00110101 11001010 10110100 01101001 10101010 00110110",
    "00101101 11010010 01010101 10100110 01101010 11001001 01010110",
    "10101010 01010101 00110011 11001100 01011010 10100101 00111100",
    "if (x < 0):  return None;  r = np.sqrt(x*x + y*y)",
    "for i in range(rows):  alpha[i] *= (1.0 - depth)",
    "np.clip(value * light, 0.0, 1.0)  // render frame",
    "while (theta < TAU):  z = np.cos(theta) * radius",
    "pixels[r, c] = color;  mask = (distance < radius)",
    "def rotate(point, angle):  return matrix @ point",
    "000101  np.sin(t * speed + phase)  101010  // glow",
    "if visible:  draw(char, x, y, color, opacity)",
    "brightness = max(0.08, dot(normal, light_dir))",
    "for row in range(height):  for col in range(width):",
    "surface[y, x] = (blue, green, red, alpha)",
    "angle += delta_time * rotation_speed  // smooth",
    "depth = np.sqrt(max(0, radius * radius - x * x))",
    "mask = np.where(distance <= radius, 1, 0)",
    "chars = '01abcdefXYZ<>[]{}()/*+-=;:,.|\\\\'",
    "color = tuple(int(channel * shade) for channel in rgb)",
    "frame = np.zeros((H, W, 4), dtype=np.uint8)",
    "if alpha > 0.04 and z > 0:  points.append(pixel)",
    "for k in range(count):  phase = k * golden_angle",
    "return (x * cos_a - z * sin_a, y, x * sin_a + z * cos_a)"
  ];

  const bluePalette = {
    dark: [10, 35, 105], mid: [20, 91, 224], bright: [91, 165, 255],
    glow: "rgba(24, 92, 255, 0.22)"
  };
  const amberPalette = {
    dark: [68, 35, 15], mid: [174, 104, 40], bright: [255, 190, 105],
    glow: "rgba(255, 142, 48, 0.18)"
  };

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    makeStars();
  }

  function makeStars() {
    const n = Math.max(75, Math.min(190, Math.round(W * H / 7000)));
    stars = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      phase: Math.random() * TAU,
      speed: 0.35 + Math.random() * 1.5,
      size: Math.random() < 0.13 ? 1.25 : 0.65,
      cross: i % 8 === 0
    }));
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  function drawStars(t) {
    for (const s of stars) {
      const tw = 0.18 + 0.82 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(185, 203, 255, ${0.18 + tw * 0.68})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
      if (s.cross && tw > 0.64) {
        ctx.strokeStyle = `rgba(125, 165, 255, ${tw * 0.62})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(s.x - 6, s.y); ctx.lineTo(s.x + 6, s.y);
        ctx.moveTo(s.x, s.y - 6); ctx.lineTo(s.x, s.y + 6);
        ctx.stroke();
      }
    }
  }

  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, r * 0.12, x, y, r * 1.65);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 1.65, 0, TAU); ctx.fill();
  }

  function getCode(row, offset) {
    const line = codeLines[(row * 3 + Math.floor(offset / 9)) % codeLines.length];
    const binary = " 01010110 00110101 11001010 10100101 01101001 10010110 ";
    return (binary + line + binary + codeLines[(row + 7) % codeLines.length] + " ").repeat(5);
  }

  // The original look is a sphere made from tightly packed horizontal code rows.
  function drawCodePlanet(cx, cy, radius, rotation, palette, strength = 1) {
    glow(cx, cy, radius, palette.glow);

    const rowGap = Math.max(3.9, radius * 0.034);
    const fontSize = Math.max(5.8, radius * 0.050);
    ctx.save();
    ctx.font = `900 ${fontSize}px Consolas, "Courier New", monospace`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const rows = Math.ceil((radius * 2) / rowGap);
    for (let ri = -rows / 2; ri <= rows / 2; ri++) {
      const ny = (ri * rowGap) / radius;
      if (Math.abs(ny) >= 0.995) continue;

      const half = radius * Math.sqrt(1 - ny * ny);
      const y = cy + ri * rowGap;
      const wave = Math.sin(ri * 0.22 + rotation * 1.7) * radius * 0.025;
      const left = cx - half + wave;
      const lineWidth = half * 2;
      const charWidth = fontSize * 0.61;
      const count = Math.max(1, Math.ceil(lineWidth / charWidth) + 3);
      const shift = (rotation * radius * 0.95 + ri * 13) % (charWidth * 12);
      const text = getCode(ri + 50, rotation * 10 + ri);
      const repeated = (text + text + text).slice(0, count + 20);

      for (let j = 0; j < count; j++) {
        const x = left + j * charWidth - (shift % charWidth);
        if (x < cx - half || x > cx + half) continue;

        const nx = (x - cx) / radius;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        // Bright rim and upper-left illumination create a rounded, dimensional surface.
        const facing = Math.max(0, -nx * 0.32 - ny * 0.48 + nz * 0.55);
        const rim = Math.pow(Math.max(0, nz), 0.45);
        const shade = Math.min(1, 0.16 + facing * 0.67 + rim * 0.27);
        const stripe = 0.74 + 0.26 * Math.sin(ri * 0.63 + rotation * 2.1);
        const v = Math.max(0.08, Math.min(1, shade * stripe));
        const edgeFade = Math.min(1, (half - Math.abs(x - cx)) / (radius * 0.075));
        const alpha = Math.max(0, Math.min(1, v * edgeFade * strength));

        const mix = Math.max(0, Math.min(1, (facing - 0.12) * 1.45));
        const base = palette.dark.map((c, k) => lerp(c, palette.mid[k], mix));
        const rgb = base.map((c, k) => Math.round(lerp(c, palette.bright[k], Math.max(0, (v - 0.58) * 1.35))));
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
        ctx.fillText(repeated[j % repeated.length], x, y);
      }
    }

    // Fine horizontal scan-lines reinforce the reference's striped terminal texture.
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgba(120, 170, 255, 0.045)";
    for (let y = cy - radius; y < cy + radius; y += rowGap * 2.1) {
      const dy = (y - cy) / radius;
      const half = radius * Math.sqrt(Math.max(0, 1 - dy * dy));
      ctx.fillRect(cx - half, y, half * 2, 0.65);
    }
    ctx.restore();
  }

  // Timed choreography follows the reference clip: apart -> merge -> blue-dominant -> separate.
  function sceneAt(t, radius) {
    const cycle = 15.6;
    const p = t % cycle;
    const leftStart = W * 0.30;
    const rightStart = W * 0.70;
    const center = W * 0.50;
    let blueX, amberX, blueA = 1, amberA = 1, blueR = radius, amberR = radius;

    if (p < 2.197) {
      const q = smooth(p / 2.197);
      blueX = lerp(leftStart, W * 0.43, q);
      amberX = lerp(rightStart, W * 0.57, q);
    } else if (p < 5.165) {
      const q = smooth((p - 2.197) / 2.968);
      blueX = lerp(W * 0.43, center - radius * 0.08, q);
      amberX = lerp(W * 0.57, center + radius * 0.08, q);
    } else if (p < 9.78) {
      const q = smooth((p - 5.165) / 4.615);
      blueX = lerp(center - radius * 0.08, center, q);
      amberX = lerp(center + radius * 0.08, center + radius * 0.10, q);
      amberA = lerp(1, 0.03, q);
      blueR = lerp(radius, radius * 1.02, q);
      amberR = radius;
    } else if (p < 12.20) {
      const q = smooth((p - 9.78) / 2.42);
      blueX = lerp(center, W * 0.43, q);
      amberX = lerp(center + radius * 0.10, W * 0.62, q);
      amberA = lerp(0.03, 0.92, q);
    } else {
      const q = smooth((p - 12.20) / 3.40);
      blueX = lerp(W * 0.43, leftStart, q);
      amberX = lerp(W * 0.62, rightStart, q);
      amberA = lerp(0.92, 1, q);
    }

    return { blueX, amberX, blueA, amberA, blueR, amberR, p };
  }

  function render(now) {
    const t = (now - start) / 1000;
    ctx.fillStyle = "#010204";
    ctx.fillRect(0, 0, W, H);

    const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 0, W * 0.5, H * 0.48, Math.max(W, H) * 0.68);
    bg.addColorStop(0, "rgba(9, 12, 22, 0.28)");
    bg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    drawStars(t);

    const radius = Math.min(W * 0.167, H * 0.235, W < 620 ? 104 : 196);
    const y = H * 0.50 + Math.sin(t * 0.62) * radius * 0.035;
    const s = sceneAt(t, radius);

    if (s.amberA > 0.05) {
      drawCodePlanet(s.amberX, y, s.amberR, -t * 0.30, amberPalette, s.amberA);
    }
    if (s.blueA > 0.05) {
      drawCodePlanet(s.blueX, y, s.blueR, t * 0.34, bluePalette, s.blueA);
    }

    requestAnimationFrame(render);
  }

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(render);
})();
