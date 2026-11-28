// ============================================================
// Adventure Mode — fly your own rocket around the Solar System!
// Arrow keys / WASD (or touch buttons) to fly, 3 layers of
// parallax stars for real depth, fly close to any world and
// press E (or tap Explore) to see its facts.
// ============================================================

(function () {
  "use strict";

  const $overlay = document.getElementById("adventure");
  const $canvas = document.getElementById("adventure-canvas");
  const $hint = document.getElementById("adventure-hint");
  const $visit = document.getElementById("adventure-visit");
  const ctx = $canvas.getContext("2d");

  // ---------- The world map (x, y, radius) ----------
  const WORLD = { w: 6400, h: 3200 };
  const MAP = [
    { id: "sun",          x: 420,  y: 1600, r: 150 },
    { id: "mercury",      x: 950,  y: 1480, r: 24 },
    { id: "venus",        x: 1280, y: 1760, r: 38 },
    { id: "earth",        x: 1650, y: 1420, r: 40 },
    { id: "the-moon",     x: 1760, y: 1300, r: 14 },
    { id: "iss",          x: 1560, y: 1560, r: 26 },
    { id: "mars",         x: 2050, y: 1780, r: 32 },
    { id: "asteroid-belt",x: 2420, y: 1550, r: 60 },
    { id: "ceres",        x: 2430, y: 1300, r: 18 },
    { id: "jupiter",      x: 2900, y: 1500, r: 95 },
    { id: "io",           x: 2770, y: 1310, r: 15 },
    { id: "europa",       x: 3060, y: 1330, r: 15 },
    { id: "saturn",       x: 3500, y: 1800, r: 80 },
    { id: "titan",        x: 3660, y: 1640, r: 17 },
    { id: "enceladus",    x: 3360, y: 1620, r: 12 },
    { id: "uranus",       x: 3980, y: 1350, r: 52 },
    { id: "neptune",      x: 4420, y: 1700, r: 50 },
    { id: "pluto",        x: 4750, y: 1420, r: 18 },
    { id: "haumea",       x: 4900, y: 1700, r: 16 },
    { id: "makemake",     x: 5050, y: 1500, r: 15 },
    { id: "eris",         x: 5200, y: 1280, r: 16 },
    { id: "kuiper-belt",  x: 4950, y: 1900, r: 60 },
    { id: "halley",       x: 2200, y: 1150, r: 20 },
    { id: "voyager-1",    x: 5450, y: 1750, r: 22 },
    { id: "oort-cloud",   x: 5650, y: 1450, r: 60 },
    { id: "orion-nebula", x: 5900, y: 1150, r: 70 },
    { id: "betelgeuse",   x: 5750, y: 1900, r: 55 },
    { id: "black-hole",   x: 6100, y: 1600, r: 45 },
    { id: "proxima-b",    x: 5550, y: 1100, r: 24 },
    { id: "trappist-1",   x: 6050, y: 1950, r: 45 },
    { id: "milky-way",    x: 6200, y: 1250, r: 60 },
    { id: "andromeda",    x: 6250, y: 1900, r: 55 }
  ];
  MAP.forEach((m) => { m.body = BODIES.find((b) => b.id === m.id); });

  // ---------- Three layers of parallax stars ("3 deep"!) ----------
  function makeLayer(count, seed) {
    let h = seed;
    const rnd = () => { h = (h * 1103515245 + 12345) % 2147483648; return h / 2147483648; };
    const pts = [];
    for (let i = 0; i < count; i++) pts.push({ x: rnd() * 800, y: rnd() * 800, r: 0.4 + rnd() * 1.4, tw: rnd() * Math.PI * 2 });
    return pts;
  }
  const LAYERS = [
    { stars: makeLayer(40, 7),  depth: 0.15, size: 0.7 },  // far away
    { stars: makeLayer(34, 42), depth: 0.4,  size: 1.0 },  // middle
    { stars: makeLayer(26, 99), depth: 0.75, size: 1.5 }   // close
  ];

  // ---------- The ship ----------
  const ship = { x: 1650, y: 1560, vx: 0, vy: 0, angle: -Math.PI / 2 };
  const keys = {};
  let running = false, near = null, frame = 0, raf = null;

  function resize() {
    $canvas.width = window.innerWidth;
    $canvas.height = window.innerHeight;
  }

  // ---------- Drawing ----------
  function grad(x, y, r, c1, c2) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    return g;
  }

  function drawBody(m, sx, sy) {
    const a = m.body.art, [c1, c2] = a.base, r = m.r;
    ctx.save();
    ctx.translate(sx, sy);
    if (a.kind === "sun") {
      ctx.globalAlpha = 0.25; ctx.fillStyle = c1;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = grad(0, 0, r, c1, c2);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    } else if (a.kind === "blackhole") {
      ctx.strokeStyle = c1; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.5, -0.3, 0, 7); ctx.stroke();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.fill();
      ctx.strokeStyle = c2; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, 7); ctx.stroke();
    } else if (a.kind === "nebula") {
      ctx.globalAlpha = 0.45; ctx.fillStyle = c2;
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.8, 0.3, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.fillStyle = c1;
      ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.1, r * 0.6, r * 0.45, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (a.kind === "galaxy") {
      ctx.rotate(-0.4);
      ctx.globalAlpha = 0.4; ctx.fillStyle = c2;
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.38, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, 7); ctx.fill();
      ctx.strokeStyle = c1; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.75, r * 0.26, 0, 0.4, 2.6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.75, r * 0.26, 0, 3.5, 5.8); ctx.stroke();
    } else if (a.kind === "belt") {
      ctx.fillStyle = a.icy ? "#cfe0ee" : "#9a8e7c";
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * 7 + m.x, d = (i % 3 + 1) * r * 0.33;
        ctx.globalAlpha = 0.5 + (i % 2) * 0.4;
        ctx.beginPath(); ctx.arc(Math.cos(ang) * d, Math.sin(ang) * d * 0.6, 2 + (i % 3) * 2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (a.kind === "comet") {
      ctx.globalAlpha = 0.3; ctx.fillStyle = c1;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 3.4, -r * 1.1); ctx.lineTo(r * 3.4, r * 1.1); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = grad(0, 0, r * 0.6, "#fff", c2);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, 7); ctx.fill();
    } else if (a.kind === "station") {
      ctx.fillStyle = "#c8882a";
      ctx.fillRect(-r * 1.3, -r * 0.5, r * 0.8, r); ctx.fillRect(r * 0.5, -r * 0.5, r * 0.8, r);
      ctx.fillStyle = "#dde2ea"; ctx.fillRect(-r * 1.4, -2, r * 2.8, 4);
      ctx.fillStyle = "#eef1f6"; ctx.fillRect(-r * 0.4, -r * 0.3, r * 0.8, r * 0.6);
    } else if (a.kind === "probe") {
      ctx.strokeStyle = "#dde2ea"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -4, r * 0.8, 0, 7); ctx.stroke();
      ctx.fillStyle = "#aab2c2"; ctx.beginPath(); ctx.arc(0, -4, r * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#c8ccd4"; ctx.fillRect(-4, r * 0.3, 8, 8);
    } else if (a.kind === "system") {
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.33 * i, r * 0.2 * i, 0, 0, 7); ctx.stroke(); }
      ctx.fillStyle = "#ff6a4a"; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = "#5aa8e0"; ctx.beginPath(); ctx.arc(r * 0.66, 0, 4, 0, 7); ctx.fill();
    } else { // planet
      if (a.rings) {
        ctx.strokeStyle = a.rings; ctx.lineWidth = r * 0.16; ctx.globalAlpha = 0.8;
        ctx.save(); ctx.rotate(a.tiltRings ? 1.2 : -0.25);
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.8, r * 0.55, 0, 0, 7); ctx.stroke(); ctx.restore();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = grad(0, 0, r, c1, c2);
      ctx.beginPath();
      if (a.squash) ctx.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, 7); else ctx.arc(0, 0, r, 0, 7);
      ctx.fill();
      if (a.continents) {
        ctx.fillStyle = "rgba(74,154,80,0.9)";
        ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.2, r * 0.35, r * 0.22, 0.4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * 0.25, r * 0.3, r * 0.25, r * 0.16, -0.3, 0, 7); ctx.fill();
      }
      if (a.spot) {
        ctx.fillStyle = a.spot;
        ctx.beginPath(); ctx.ellipse(r * 0.3, r * 0.25, r * 0.22, r * 0.13, 0, 0, 7); ctx.fill();
      }
    }
    // label
    ctx.fillStyle = "rgba(232,236,248,0.85)";
    ctx.font = "13px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(m.body.name, 0, m.r + 22);
    ctx.restore();
  }

  function drawShip() {
    const cx = $canvas.width / 2, cy = $canvas.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ship.angle + Math.PI / 2);
    const moving = Math.abs(ship.vx) + Math.abs(ship.vy) > 0.4;
    if (moving) { // flickering flame
      ctx.fillStyle = frame % 6 < 3 ? "#ffb347" : "#ffe28a";
      ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(0, 30 + (frame % 4) * 2); ctx.lineTo(5, 16); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#e8ecf4"; ctx.strokeStyle = "#9aa4b8"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.quadraticCurveTo(10, -2, 7, 16); ctx.lineTo(-7, 16); ctx.quadraticCurveTo(-10, -2, 0, -20);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d04a5a";
    ctx.beginPath(); ctx.moveTo(7, 6); ctx.lineTo(15, 18); ctx.lineTo(7, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-7, 6); ctx.lineTo(-15, 18); ctx.lineTo(-7, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5ad0e8"; ctx.beginPath(); ctx.arc(0, -6, 4, 0, 7); ctx.fill();
    ctx.restore();
  }

  function loop() {
    if (!running) return;
    frame++;
    const acc = 0.38, max = 9;
    if (keys.ArrowLeft || keys.a) ship.vx -= acc;
    if (keys.ArrowRight || keys.d) ship.vx += acc;
    if (keys.ArrowUp || keys.w) ship.vy -= acc;
    if (keys.ArrowDown || keys.s) ship.vy += acc;
    ship.vx = Math.max(-max, Math.min(max, ship.vx)) * 0.985;
    ship.vy = Math.max(-max, Math.min(max, ship.vy)) * 0.985;
    ship.x = Math.max(60, Math.min(WORLD.w - 60, ship.x + ship.vx));
    ship.y = Math.max(60, Math.min(WORLD.h - 60, ship.y + ship.vy));
    if (Math.abs(ship.vx) + Math.abs(ship.vy) > 0.6) ship.angle = Math.atan2(ship.vy, ship.vx);

    const W = $canvas.width, H = $canvas.height;
    const camX = ship.x - W / 2, camY = ship.y - H / 2;

    ctx.fillStyle = "#06081a";
    ctx.fillRect(0, 0, W, H);

    // three layers of stars, each scrolling at its own depth
    LAYERS.forEach((layer) => {
      ctx.fillStyle = "#fff";
      const ox = camX * layer.depth, oy = camY * layer.depth;
      for (const s of layer.stars) {
        const x = ((s.x - ox) % 800 + 800) % 800;
        const y = ((s.y - oy) % 800 + 800) % 800;
        for (let tx = 0; tx < W + 800; tx += 800) {
          for (let ty = 0; ty < H + 800; ty += 800) {
            const px = x + tx - 400, py = y + ty - 400;
            if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;
            ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(s.tw + frame * 0.03));
            ctx.beginPath(); ctx.arc(px, py, s.r * layer.size, 0, 7); ctx.fill();
          }
        }
      }
    });
    ctx.globalAlpha = 1;

    // worlds
    near = null;
    for (const m of MAP) {
      const sx = m.x - camX, sy = m.y - camY;
      if (sx > -200 && sx < W + 200 && sy > -200 && sy < H + 200) drawBody(m, sx, sy);
      const d = Math.hypot(ship.x - m.x, ship.y - m.y);
      if (d < m.r + 90 && (!near || d < near.d)) near = { m, d };
    }

    drawShip();

    // proximity UI
    if (near) {
      $visit.hidden = false;
      $visit.textContent = `🔭 Explore ${near.m.body.name}`;
    } else {
      $visit.hidden = true;
    }

    raf = requestAnimationFrame(loop);
  }

  function explore() {
    if (near && window.SpaceApp) window.SpaceApp.openModal(near.m.id);
  }

  function start() {
    resize();
    running = true;
    $overlay.classList.add("open");
    document.body.classList.add("adventure-open");
    $hint.classList.add("show");
    setTimeout(() => $hint.classList.remove("show"), 5000);
    loop();
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    $overlay.classList.remove("open");
    document.body.classList.remove("adventure-open");
  }

  // ---------- Controls ----------
  document.getElementById("adventure-start").addEventListener("click", start);
  document.getElementById("adventure-exit").addEventListener("click", stop);
  $visit.addEventListener("click", explore);
  window.addEventListener("resize", () => { if (running) resize(); });

  document.addEventListener("keydown", (e) => {
    if (!running) return;
    keys[e.key] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
    if (e.key === "e" || e.key === "E" || e.key === "Enter") explore();
    if (e.key === "Escape" && !document.getElementById("modal").classList.contains("open")) stop();
  });
  document.addEventListener("keyup", (e) => { keys[e.key] = false; });

  // touch D-pad
  document.querySelectorAll("#adventure .dpad button").forEach((btn) => {
    const k = btn.dataset.key;
    const on = (e) => { e.preventDefault(); keys[k] = true; };
    const off = (e) => { e.preventDefault(); keys[k] = false; };
    btn.addEventListener("pointerdown", on);
    btn.addEventListener("pointerup", off);
    btn.addEventListener("pointerleave", off);
    btn.addEventListener("pointercancel", off);
  });
})();
