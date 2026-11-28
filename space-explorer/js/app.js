// Seb's Space Explorer — SVG illustrations, rendering, search, modal
(function () {
  "use strict";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // Deterministic pseudo-random from a string seed
  function rng(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }

  function stars(uid, n) {
    const r = rng(uid);
    let out = "";
    for (let i = 0; i < n; i++) {
      const x = 8 + r() * 214, y = 8 + r() * 234, rad = 0.5 + r() * 1.2, o = 0.3 + r() * 0.6;
      const blink = i % 3 === 0 ? ` class="tw" style="animation-delay:${(r() * 3).toFixed(1)}s"` : "";
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad.toFixed(1)}" fill="#fff" opacity="${o.toFixed(2)}"${blink}/>`;
    }
    return out;
  }

  const SHIP = `
    <g class="ship">
      <path d="M0 0 C 6 -14, 6 -26, 0 -34 C -6 -26, -6 -14, 0 0 Z" fill="#e8ecf4" stroke="#9aa4b8" stroke-width="1"/>
      <circle cx="0" cy="-22" r="3.4" fill="#5ad0e8" stroke="#2a6a88" stroke-width="1"/>
      <path d="M-5 -8 L -11 2 L -4 -1 Z" fill="#d04a5a"/>
      <path d="M5 -8 L 11 2 L 4 -1 Z" fill="#d04a5a"/>
      <path d="M0 0 C 2.5 5, -2.5 5, 0 11 C 1.5 7, -1.5 4, 0 0 Z" fill="#ffb347" class="flame"/>
      <path d="M0 1 C 1.4 4, -1.4 4, 0 7 Z" fill="#ffe28a" class="flame" style="animation-delay:0.15s"/>
    </g>`;

  function planetArt(b, uid, cx, cy, R) {
    const a = b.art;
    let out = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#g-${uid})"/>`;
    const clip = `clip-path="url(#c-${uid})"`;
    if (a.bands) {
      a.bands.forEach((col, i) => {
        const y = cy - R + (i + 0.7) * (2 * R / (a.bands.length + 1));
        out += `<ellipse cx="${cx}" cy="${y}" rx="${R}" ry="${R * 0.13}" fill="${col}" opacity="0.75" ${clip}/>`;
      });
    }
    if (a.continents) {
      out += `<g ${clip} fill="#4a9a50" opacity="0.95">
        <path d="M ${cx - R * 0.55} ${cy - R * 0.35} q 14 -10 26 -2 q 10 8 -2 16 q -16 6 -26 -2 q -6 -6 2 -12 Z"/>
        <path d="M ${cx + R * 0.1} ${cy + R * 0.15} q 12 -4 18 6 q 4 10 -8 14 q -12 2 -16 -8 q -2 -8 6 -12 Z"/>
        <path d="M ${cx - R * 0.3} ${cy + R * 0.45} q 8 -4 14 2 q 4 6 -4 8 q -10 2 -12 -4 Z"/>
      </g>
      <g ${clip} fill="#ffffff" opacity="0.8">
        <ellipse cx="${cx - R * 0.2}" cy="${cy - R * 0.62}" rx="${R * 0.5}" ry="${R * 0.1}"/>
        <ellipse cx="${cx + R * 0.3}" cy="${cy + R * 0.5}" rx="${R * 0.4}" ry="${R * 0.08}"/>
        <ellipse cx="${cx}" cy="${cy - R * 0.9}" rx="${R * 0.45}" ry="${R * 0.14}"/>
      </g>`;
    }
    if (a.craters) {
      const r = rng(uid + "cr");
      for (let i = 0; i < 7; i++) {
        const ang = r() * Math.PI * 2, d = r() * R * 0.7;
        const x = cx + Math.cos(ang) * d, y = cy + Math.sin(ang) * d, cr = 2 + r() * R * 0.12;
        out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cr.toFixed(1)}" fill="#000" opacity="0.15" ${clip}/>
                <circle cx="${(x - cr * 0.25).toFixed(1)}" cy="${(y - cr * 0.25).toFixed(1)}" r="${(cr * 0.7).toFixed(1)}" fill="#fff" opacity="0.08" ${clip}/>`;
      }
    }
    if (a.cracks) {
      out += `<g ${clip} stroke="#b06a4a" stroke-width="1.3" fill="none" opacity="0.7">
        <path d="M ${cx - R} ${cy - 10} q ${R} 18 ${2 * R} -6"/>
        <path d="M ${cx - R * 0.8} ${cy + R * 0.4} q ${R * 0.9} -10 ${R * 1.7} 8"/>
        <path d="M ${cx - R * 0.3} ${cy - R} q 10 ${R} -6 ${2 * R}"/>
      </g>`;
    }
    if (a.volcanic) {
      const r = rng(uid + "v");
      for (let i = 0; i < 6; i++) {
        const ang = r() * Math.PI * 2, d = r() * R * 0.65;
        out += `<circle cx="${(cx + Math.cos(ang) * d).toFixed(1)}" cy="${(cy + Math.sin(ang) * d).toFixed(1)}" r="${(2 + r() * 4).toFixed(1)}" fill="#c0402a" opacity="0.8" ${clip}/>`;
      }
    }
    if (a.heart) {
      out += `<path d="M ${cx + R * 0.15} ${cy + R * 0.25} c 4 -8 16 -6 16 3 c 0 8 -10 13 -16 17 c -6 -4 -16 -9 -16 -17 c 0 -9 12 -11 16 -3 Z" fill="#e8d8c0" opacity="0.9" ${clip}/>`;
    }
    if (a.brightspot) out += `<circle cx="${cx + R * 0.25}" cy="${cy - R * 0.2}" r="3" fill="#fff" opacity="0.95"/>`;
    if (a.ice) {
      out += `<ellipse cx="${cx}" cy="${cy - R * 0.9}" rx="${R * 0.5}" ry="${R * 0.16}" fill="#fff" opacity="0.85" ${clip}/>
              <ellipse cx="${cx}" cy="${cy + R * 0.92}" rx="${R * 0.4}" ry="${R * 0.13}" fill="#fff" opacity="0.8" ${clip}/>`;
    }
    if (a.spot) out += `<ellipse cx="${cx + R * 0.35}" cy="${cy + R * 0.3}" rx="${R * 0.22}" ry="${R * 0.14}" fill="${a.spot}" ${clip}/>`;
    if (a.geysers) {
      out += `<g stroke="#dce8f4" stroke-width="2" opacity="0.8" stroke-linecap="round">
        <path d="M ${cx - 6} ${cy + R} l -6 16" fill="none"/>
        <path d="M ${cx} ${cy + R} l 0 20" fill="none"/>
        <path d="M ${cx + 6} ${cy + R} l 6 16" fill="none"/>
      </g>`;
    }
    if (a.haze) out += `<circle cx="${cx}" cy="${cy}" r="${R + 5}" fill="none" stroke="${b.art.base[0]}" stroke-width="4" opacity="0.35"/>`;
    // sphere shading
    out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#sh-${uid})"/>`;
    if (a.rings) {
      const tilt = a.tiltRings ? 70 : -14;
      out = `<g transform="rotate(${tilt} ${cx} ${cy})">
               <ellipse cx="${cx}" cy="${cy}" rx="${R * 1.9}" ry="${R * 0.55}" fill="none" stroke="${a.rings}" stroke-width="6" opacity="0.5"/>
             </g>` + out + `
             <g transform="rotate(${tilt} ${cx} ${cy})">
               <path d="M ${cx - R * 1.9} ${cy} A ${R * 1.9} ${R * 0.55} 0 0 0 ${cx + R * 1.9} ${cy}" fill="none" stroke="${a.rings}" stroke-width="6" opacity="0.9"/>
             </g>`;
    }
    if (a.redstar) out += `<circle cx="38" cy="46" r="12" fill="#ff5a3a"/><circle cx="38" cy="46" r="20" fill="#ff5a3a" opacity="0.25"/>`;
    return out;
  }

  function artSVG(b, big) {
    const uid = b.id + (big ? "-b" : "");
    const W = 230, H = 250, cx = 115, cy = 118;
    const a = b.art;
    const [c1, c2] = a.base;
    let R = a.kind === "sun" ? 52 : 46;
    if (a.squash) R = 40;
    let inner = "";

    const defs = `
      <radialGradient id="g-${uid}" cx="38%" cy="32%" r="80%">
        <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
      </radialGradient>
      <radialGradient id="sh-${uid}" cx="35%" cy="30%" r="90%">
        <stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.45"/>
      </radialGradient>
      <radialGradient id="glow-${uid}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.7"/><stop offset="100%" stop-color="${c1}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="c-${uid}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>`;

    if (a.kind === "sun") {
      let flames = "";
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const x1 = cx + Math.cos(ang) * (R + 2), y1 = cy + Math.sin(ang) * (R + 2);
        const x2 = cx + Math.cos(ang) * (R + 14 + (i % 2) * 8), y2 = cy + Math.sin(ang) * (R + 14 + (i % 2) * 8);
        flames += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c1}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>`;
      }
      inner = `<circle cx="${cx}" cy="${cy}" r="${R + 34}" fill="url(#glow-${uid})"/>${flames}
               <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#g-${uid})"/>
               <circle cx="${cx - 14}" cy="${cy - 10}" r="6" fill="#fff" opacity="0.25"/>
               <circle cx="${cx + 16}" cy="${cy + 14}" r="4" fill="${c2}" opacity="0.5"/>`;
    } else if (a.kind === "belt") {
      const r = rng(uid), rockFill = a.icy ? "#cfe0ee" : "#9a8e7c";
      let rocks = "";
      for (let i = 0; i < 26; i++) {
        const t = i / 26, x = 16 + t * 198, y = cy - 26 + Math.sin(t * Math.PI * 2 + r() * 2) * 30 + r() * 26;
        const rr = 1.5 + r() * (a.sphere ? 2.5 : 5);
        rocks += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${rockFill}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
      }
      inner = a.sphere
        ? `<circle cx="${cx}" cy="${cy}" r="78" fill="none" stroke="${c1}" stroke-width="16" opacity="0.18"/>
           <circle cx="${cx}" cy="${cy}" r="8" fill="#ffd97a"/>${rocks}`
        : rocks;
    } else if (a.kind === "comet") {
      inner = `<path d="M ${cx + 20} ${cy - 2} L 220 30 L 214 54 L ${cx + 16} ${cy + 12} Z" fill="${c1}" opacity="0.3"/>
               <path d="M ${cx + 18} ${cy} L 224 46 L 210 70 L ${cx + 14} ${cy + 14} Z" fill="${c1}" opacity="0.2"/>
               <circle cx="${cx}" cy="${cy + 6}" r="17" fill="url(#g-${uid})"/>
               <circle cx="${cx}" cy="${cy + 6}" r="26" fill="url(#glow-${uid})"/>`;
    } else if (a.kind === "nebula") {
      inner = `<ellipse cx="${cx}" cy="${cy}" rx="78" ry="62" fill="${c2}" opacity="0.4"/>
               <ellipse cx="${cx - 18}" cy="${cy - 12}" rx="50" ry="40" fill="${c1}" opacity="0.5"/>
               <ellipse cx="${cx + 24}" cy="${cy + 16}" rx="42" ry="32" fill="${c1}" opacity="0.35"/>
               <ellipse cx="${cx + 6}" cy="${cy - 20}" rx="26" ry="18" fill="#fff" opacity="0.25"/>
               <circle cx="${cx - 8}" cy="${cy - 4}" r="2.4" fill="#fff"/><circle cx="${cx + 20}" cy="${cy + 8}" r="1.8" fill="#fff"/>
               <circle cx="${cx - 28}" cy="${cy + 18}" r="1.6" fill="#fff"/><circle cx="${cx + 2}" cy="${cy + 24}" r="2" fill="#fff"/>`;
    } else if (a.kind === "blackhole") {
      inner = `<g transform="rotate(-18 ${cx} ${cy})">
                 <ellipse cx="${cx}" cy="${cy}" rx="74" ry="22" fill="none" stroke="${c1}" stroke-width="7" opacity="0.85"/>
                 <ellipse cx="${cx}" cy="${cy}" rx="58" ry="15" fill="none" stroke="${c2}" stroke-width="5" opacity="0.9"/>
               </g>
               <circle cx="${cx}" cy="${cy}" r="30" fill="#000"/>
               <circle cx="${cx}" cy="${cy}" r="31.5" fill="none" stroke="${c1}" stroke-width="2.5" opacity="0.9"/>`;
    } else if (a.kind === "galaxy") {
      inner = `<g transform="rotate(-24 ${cx} ${cy})">
                 <ellipse cx="${cx}" cy="${cy}" rx="80" ry="30" fill="${c2}" opacity="0.3"/>
                 <path d="M ${cx} ${cy} q 50 -34 76 2" stroke="${c1}" stroke-width="9" fill="none" opacity="0.65" stroke-linecap="round"/>
                 <path d="M ${cx} ${cy} q -50 34 -76 -2" stroke="${c1}" stroke-width="9" fill="none" opacity="0.65" stroke-linecap="round"/>
                 <path d="M ${cx} ${cy} q 38 26 70 -8" stroke="#fff" stroke-width="3" fill="none" opacity="0.35" stroke-linecap="round"/>
                 <path d="M ${cx} ${cy} q -38 -26 -70 8" stroke="#fff" stroke-width="3" fill="none" opacity="0.35" stroke-linecap="round"/>
                 <circle cx="${cx}" cy="${cy}" r="14" fill="#fff" opacity="0.9"/>
                 <circle cx="${cx}" cy="${cy}" r="24" fill="${c1}" opacity="0.4"/>
               </g>`;
    } else if (a.kind === "station") {
      inner = `<g transform="rotate(-10 ${cx} ${cy})">
                 <rect x="${cx - 86}" y="${cy - 26}" width="34" height="52" rx="3" fill="#c8882a"/>
                 <rect x="${cx - 46}" y="${cy - 26}" width="34" height="52" rx="3" fill="#c8882a"/>
                 <rect x="${cx + 12}" y="${cy - 26}" width="34" height="52" rx="3" fill="#c8882a"/>
                 <rect x="${cx + 52}" y="${cy - 26}" width="34" height="52" rx="3" fill="#c8882a"/>
                 <g stroke="#7a5a1a" stroke-width="1">${[0,1,2,3].map(i=>`<line x1="${cx-86+i*40+8}" y1="${cy-26}" x2="${cx-86+i*40+8}" y2="${cy+26}"/><line x1="${cx-86+i*40+17}" y1="${cy-26}" x2="${cx-86+i*40+17}" y2="${cy+26}"/><line x1="${cx-86+i*40+26}" y1="${cy-26}" x2="${cx-86+i*40+26}" y2="${cy+26}"/>`).join("")}</g>
                 <rect x="${cx - 90}" y="${cy - 2.5}" width="180" height="5" rx="2.5" fill="#dde2ea"/>
                 <rect x="${cx - 30}" y="${cy - 9}" width="60" height="18" rx="8" fill="url(#g-${uid})" stroke="#8a94a8"/>
                 <circle cx="${cx - 18}" cy="${cy}" r="3" fill="#5ad0e8" class="tw"/><circle cx="${cx}" cy="${cy}" r="3" fill="#5ad0e8" class="tw" style="animation-delay:0.8s"/><circle cx="${cx + 18}" cy="${cy}" r="3" fill="#5ad0e8" class="tw" style="animation-delay:1.6s"/>
               </g>`;
    } else if (a.kind === "probe") {
      inner = `<g transform="rotate(8 ${cx} ${cy})">
                 <circle cx="${cx}" cy="${cy - 10}" r="34" fill="none" stroke="#dde2ea" stroke-width="3"/>
                 <path d="M ${cx - 34} ${cy - 10} A 34 34 0 0 1 ${cx + 34} ${cy - 10}" fill="#aab2c2" opacity="0.6"/>
                 <circle cx="${cx}" cy="${cy - 10}" r="5" fill="#eef1f6"/>
                 <line x1="${cx}" y1="${cy - 10}" x2="${cx}" y2="${cy - 44}" stroke="#dde2ea" stroke-width="2"/>
                 <rect x="${cx - 9}" y="${cy + 18}" width="18" height="16" rx="2" fill="#c8ccd4"/>
                 <line x1="${cx + 9}" y1="${cy + 24}" x2="${cx + 78}" y2="${cy + 38}" stroke="#b8a860" stroke-width="2.5"/>
                 <line x1="${cx - 9}" y1="${cy + 24}" x2="${cx - 64}" y2="${cy + 44}" stroke="#dde2ea" stroke-width="2"/>
                 <circle cx="${cx + 2}" cy="${cy + 26}" r="4.5" fill="#e8c84a"/>
               </g>`;
    } else if (a.kind === "system") {
      const r = rng(uid);
      let planets = "";
      for (let i = 0; i < 7; i++) {
        const orbR = 26 + i * 11;
        const ang = r() * Math.PI * 2;
        const px = cx + Math.cos(ang) * orbR, py = cy + Math.sin(ang) * orbR * 0.45;
        planets += `<ellipse cx="${cx}" cy="${cy}" rx="${orbR}" ry="${orbR * 0.45}" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.25"/>
                    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(3 + (i % 3)).toFixed(1)}" fill="${i === 3 || i === 4 ? "#5aa8e0" : "#c8a888"}"/>`;
      }
      inner = `${planets}<circle cx="${cx}" cy="${cy}" r="11" fill="#ff6a4a"/><circle cx="${cx}" cy="${cy}" r="17" fill="#ff6a4a" opacity="0.3"/>`;
    } else { // planet
      if (a.squash) {
        inner = `<g transform="scale(1.35 0.78) translate(${cx * (1/1.35 - 1)} ${cy * (1/0.78 - 1)})">${planetArt(b, uid, cx, cy, R)}</g>`;
      } else {
        inner = planetArt(b, uid, cx, cy, R);
      }
    }

    // Moons orbiting (card + modal), for bodies with moons
    let moonsArt = "";
    if (typeof b.moons === "number" && b.moons > 0) {
      const show = Math.min(b.moons, 6);
      const r = rng(uid + "m");
      for (let i = 0; i < show; i++) {
        const ang = (i / show) * Math.PI * 2 + r();
        const d = R + 22 + (i % 2) * 10;
        moonsArt += `<circle cx="${(cx + Math.cos(ang) * d * 1.15).toFixed(1)}" cy="${(cy + Math.sin(ang) * d * 0.75).toFixed(1)}" r="${(2 + r() * 2).toFixed(1)}" fill="#cfd4dc"/>`;
      }
      moonsArt += `<ellipse cx="${cx}" cy="${cy}" rx="${R + 28}" ry="${(R + 28) * 0.62}" fill="none" stroke="#fff" stroke-width="0.6" opacity="0.18"/>`;
    }

    const ship = big ? `<g transform="translate(196 196) rotate(-30)">${SHIP}</g>` : "";

    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustration of ${esc(b.name)}" class="space-art">
      <defs>${defs}</defs>
      <rect width="${W}" height="${H}" rx="18" fill="#0b0d1a"/>
      ${stars(uid, 40)}
      ${moonsArt}${inner}${ship}
    </svg>`;
  }

  // ---------- Rendering ----------
  const state = { query: "", category: "all" };
  const $sections = document.getElementById("sections");
  const $count = document.getElementById("result-count");
  const $search = document.getElementById("search");
  const $chips = document.getElementById("chips");
  const $modal = document.getElementById("modal");
  const $modalBody = document.getElementById("modal-body");

  const LIFE_PILL = {
    yes:     { cls: "life-yes",     label: "🐾 Animals live here!" },
    maybe:   { cls: "life-maybe",   label: "👽 Life… maybe?" },
    no:      { cls: "life-no",      label: "🚫 No life possible" },
    visited: { cls: "life-visited", label: "🚀 Animals have visited!" }
  };

  function matches(b) {
    if (state.category !== "all" && b.category !== state.category) return false;
    if (!state.query) return true;
    const q = state.query.toLowerCase();
    return [b.name, b.tagline, b.description, (b.moonNames || []).join(" "),
      b.facts.join(" "), b.life.text, (b.life.animals || []).map(a => a.n).join(" ")]
      .join(" ").toLowerCase().includes(q);
  }

  function card(b) {
    const pill = LIFE_PILL[b.life.status];
    const moons = typeof b.moons === "number"
      ? `<span class="moon-badge">🌙 ${b.moons} moon${b.moons === 1 ? "" : "s"}</span>` : "";
    return `<article class="card" data-id="${b.id}" tabindex="0" role="button" aria-label="Fly up close to ${esc(b.name)}">
      <div class="card-art">${artSVG(b, false)}</div>
      <div class="card-info">
        <h3>${esc(b.name)}</h3>
        <p class="tagline">${esc(b.tagline)}</p>
        <div class="badges">${moons}<span class="life-pill ${pill.cls}">${pill.label}</span></div>
      </div>
    </article>`;
  }

  function render() {
    const cats = state.category === "all" ? Object.keys(CATEGORIES) : [state.category];
    let total = 0, html = "";
    cats.forEach((cat) => {
      const list = BODIES.filter((b) => b.category === cat && matches(b));
      if (!list.length) return;
      total += list.length;
      html += `<section class="cat-section">
        <header class="cat-header"><h2>${esc(CATEGORIES[cat].label)} <span class="cat-count">${list.length}</span></h2>
        <p>${esc(CATEGORIES[cat].blurb)}</p></header>
        <div class="grid">${list.map(card).join("")}</div></section>`;
    });
    $sections.innerHTML = html || `<p class="no-results">Nothing found for “${esc(state.query)}” — try “moons”, “black hole” or “penguin”.</p>`;
    $count.textContent = `${total} place${total === 1 ? "" : "s"} shown of ${BODIES.length}`;
  }

  function openModal(b) {
    const pill = LIFE_PILL[b.life.status];
    const statBoxes = b.stats.map((s) =>
      `<div class="fact-box"><h4>${esc(s.label)}</h4><p>${esc(s.value)}</p></div>`).join("");
    const moonsLine = b.moonNames && b.moonNames.length
      ? `<p class="moons-line">🌙 Moons: ${b.moonNames.map(esc).join(" · ")}</p>` : "";
    const animals = (b.life.animals || []).map((a) =>
      `<div class="animal"><span class="animal-e">${a.e}</span><div><strong>${esc(a.n)}</strong><p>${esc(a.d)}</p></div></div>`).join("");

    $modalBody.innerHTML = `
      <div class="modal-hero">
        <div class="modal-art">${artSVG(b, true)}</div>
        <div class="modal-title">
          <span class="cat-pill">${esc(CATEGORIES[b.category].label)}</span>
          <h2>${esc(b.name)}</h2>
          <p class="tagline">${esc(b.tagline)}</p>
          <span class="life-pill big ${pill.cls}">${pill.label}</span>
          ${moonsLine}
        </div>
      </div>
      <p class="desc">${esc(b.description)}</p>
      <div class="fact-grid">${statBoxes}</div>
      <h3 class="sec">🚀 Space facts</h3>
      <ul class="facts">${b.facts.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      <h3 class="sec">🐾 ${esc(b.life.title)}</h3>
      <p class="life-text">${esc(b.life.text)}</p>
      ${animals ? `<div class="animal-grid">${animals}</div>` : ""}`;

    $modal.classList.add("open");
    document.body.classList.add("modal-open");
    $modal.querySelector(".modal-card").scrollTop = 0;
    $modal.querySelector(".modal-close").focus();
  }

  function closeModal() {
    $modal.classList.remove("open");
    document.body.classList.remove("modal-open");
  }

  $search.addEventListener("input", (e) => { state.query = e.target.value.trim(); render(); });
  $chips.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-cat]");
    if (!btn) return;
    state.category = btn.dataset.cat;
    $chips.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === btn));
    render();
  });
  function cardAction(e) {
    const el = e.target.closest(".card");
    if (!el) return;
    if (e.type === "keydown") { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); }
    const b = BODIES.find((x) => x.id === el.dataset.id);
    if (b) openModal(b);
  }
  $sections.addEventListener("click", cardAction);
  $sections.addEventListener("keydown", cardAction);
  $modal.addEventListener("click", (e) => { if (e.target === $modal || e.target.closest(".modal-close")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  $chips.innerHTML = `<button data-cat="all" class="active">Everything</button>` +
    Object.entries(CATEGORIES).map(([id, c]) => `<button data-cat="${id}">${esc(c.label)}</button>`).join("");
  document.getElementById("body-total").textContent = BODIES.length;
  render();

  // Let Adventure Mode open the fact panels
  window.SpaceApp = { openModal: (id) => { const b = BODIES.find((x) => x.id === id); if (b) openModal(b); } };
})();
