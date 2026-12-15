/* CASI home hero: "Chromatic tides" optical field. No dependencies.
   Install in <helmet>: <script src="./casi-tides.js" defer></script>
   Use in markup:       <casi-tides></casi-tides>  (fills its parent)

   A port of the Chromatic tides VII generator. To change the look, paste a
   generator export (or an export from the ?tune panel) over SITE below.

   The generator drew most glyphs with up to four ctx.filter blur passes each,
   about 900 filtered draws a frame, which is what made it lag. Here the CPU
   does the same per-cell maths as the generator on a small grid, packs the
   result into a data texture, and one WebGL shader draws every glyph as a
   soft-edged shape. A blurred edge then costs the same as a sharp one.

   Other savings: about 0.6 megapixels of backing store (the image is soft, so
   the browser upscales it with no visible loss), 30 fps cap, no work while
   the hero is off screen or the tab is hidden, a single still frame under
   prefers-reduced-motion, and ResizeObserver in place of per-frame layout
   reads. The element is a custom element, so it starts and stops itself when
   the Home screen mounts and unmounts. Its canvas lives in a shadow root, so
   the template runtime never copies it into the React tree. */
(() => {
  'use strict';
  if (!window.customElements || customElements.get('casi-tides')) return;

  // ---- Tuning ---------------------------------------------------------------
  const MAX_PIXELS = 640000;   // backing store cap; CSS upscales the rest (data-max-pixels overrides)
  const MAX_DPR = 1.5;         // same cap as the generator
  const FRAME_MS = 1000 / 30;  // frame cap; the drift is slow

  // Generator export. Replace this whole object to change the hero.
  const SITE = {
    greenStrength: 1.12, blueStrength: 0.86, lavStrength: 1.22, greenSat: 1.27, blueSat: 1, lavSat: 1.25,
    greenShift: 0.39, blueShift: 0, lavShift: 0, globalSat: 1, cycleAmount: 0.15, cycleSpeed: 0.35, fieldColor: 1,
    glyphColor: 1.08, preset: 'Organic optical', palette: 'Mixed brand', blend: 'Darken', motion: 'Free drift',
    blobShape: 'Soft clouds', speed: 1.35, count: 2, scale: 0.85, deform: 0.47, irregularity: 0.66, stretch: 1.35,
    edge: 0.72, depth: 0.69, hue: 0.92, haze: 0.54, light: 1, columns: 14, darkSize: 0.83, lightSize: 1.02,
    secondary: 0.45, secondaryMin: 0.65, secondaryMax: 1.4, secondaryMode: 'Complementary', secondaryHue: 0.9,
    core: 0.4, coreContrast: 0.4, blur: 0.57, shadowDiffusion: 0.7, contrast: 0.87, shadowContrast: 0.82, halo: 0.8,
    inertia: 0.14, rotation: 0.38, sensitivity: 1.25, glyph: 'Rounded square', secondaryGlyph: 'Match primary',
    orientation: 0, vignette: 0.24, vignetteWidth: 0.75, focus: 0.24, grain: 0.12, grainSize: 1, texture: 'Fine',
    time: 781.971809999961, rotationPhase: 220.73804800003202, colorPhase: 100.52136499999418,
    blobs: [
      { x: 0.25428293691948056, y: 0.5416438712272793, vx: -0.10981903681531549, vy: -0.020320058981887996, phase: 4.448310506221373, angle: 4.80158320366568, r: 0.3784439605101943, rate: 1.059379850141704, weight: 0.8077384930336848 },
      { x: 0.2818767430726439, y: 0.12183096539229155, vx: 0.09322226692456752, vy: 0.005787569778040052, phase: 3.898879840967944, angle: 4.63750224018842, r: 0.3458207299886271, rate: 1.2247846875339747, weight: 0.6786096453131177 },
      { x: 0.4174765096977353, y: 0.3233725957106799, vx: -0.10869247569702566, vy: 0.10882536239456385, phase: 5.662547050734982, angle: 3.879839719119715, r: 0.3654198483098299, rate: 0.5244451316073537, weight: 0.7201365323271602 },
      { x: 0.6647705982904881, y: 0.5161874475888908, vx: -0.07760150831658393, vy: 0.10130429215729236, phase: 1.9659527305897793, angle: 4.062100025427994, r: 0.42791298881638795, rate: 1.0342303700745106, weight: 0.9981860943580978 },
      { x: 0.8685267991386354, y: 0.8064042099285871, vx: -0.06520814206451178, vy: -0.010734977438114584, phase: 4.101507453631144, angle: 5.641470453376649, r: 0.43125289371237163, rate: 1.2795503130182624, weight: 0.8241228293580936 },
      { x: 0.1225445803720504, y: 0.7537117600440979, vx: -0.043239817521534864, vy: -0.04532507878728211, phase: 1.0043247918791605, angle: 1.1144177327295766, r: 0.37281420005019755, rate: 0.7170257341116667, weight: 0.7314322226052173 },
      { x: 0.297679940238595, y: 0.9385936202015728, vx: 0.06198147906921804, vy: -0.10661735581699759, phase: 2.5058793373079973, angle: 5.077147667167941, r: 0.3729036132898182, rate: 0.5862376431003213, weight: 0.711966075487435 },
      { x: 0.7566762228962034, y: 0.7259842758066952, vx: -0.0631938753137365, vy: -0.013371643219143152, phase: 3.6414443008492237, angle: 3.628086127143819, r: 0.38892087297979744, rate: 0.8937285885214805, weight: 0.6979110269783997 },
    ],
    paletteHex: ['#C3D4C7', '#A4B6B6', '#B7D0E8', '#437FD5', '#2E4057', '#CCCEF2', '#7397F1', '#2E2C3E', '#ECEDEF', '#0D030C'],
  };

  // ---- Generator tables -----------------------------------------------------
  const DEFAULTS = { greenStrength: 1, blueStrength: 1, lavStrength: 1, greenSat: 1, blueSat: 1, lavSat: 1, greenShift: 0, blueShift: 0, lavShift: 0, globalSat: 1, cycleAmount: 0.15, cycleSpeed: 0.35, fieldColor: 1, glyphColor: 1, preset: 'Organic optical', palette: 'Mixed brand', blend: 'Darken', motion: 'Free drift', blobShape: 'Organic', speed: 1.35, count: 4, scale: 0.85, deform: 0.44, irregularity: 0.66, stretch: 1.35, edge: 0.72, depth: 0.69, hue: 0.82, haze: 0.53, light: 1, columns: 11, darkSize: 0.83, lightSize: 1.02, secondary: 0.37, secondaryMin: 0.65, secondaryMax: 1.4, secondaryMode: 'Complementary', secondaryHue: 0.85, core: 0.40, coreContrast: 0.25, blur: 0.57, shadowDiffusion: 0.70, contrast: 0.83, shadowContrast: 0.78, halo: 0.74, inertia: 0.14, rotation: 0.38, sensitivity: 1.25, glyph: 'Circle', secondaryGlyph: 'Match primary', orientation: 0, vignette: 0.24, vignetteWidth: 0.75, focus: 0.24, grain: 0.12, grainSize: 1, texture: 'Fine' };
  const PRESETS = { 'Organic optical': {}, 'Blue interference': { palette: 'Blue / lavender', haze: 0.34, depth: 0.8, hue: 0.72, count: 3, secondaryMode: 'Inverse', shadowContrast: 0.84 }, 'Sage and lavender': { palette: 'Mixed brand', haze: 0.67, hue: 0.9, secondaryHue: 1, depth: 0.61, shadowDiffusion: 0.78 }, 'Diffuse shadows': { darkSize: 0.92, shadowDiffusion: 0.95, blur: 0.64, shadowContrast: 0.63, halo: 0.9 }, 'Large drifting tides': { count: 2, scale: 1.45, stretch: 1.6, irregularity: 0.45, speed: 0.85 }, 'Finer optical grid': { columns: 19, secondary: 0.40, scale: 0.7, count: 5 }, 'Geometry test': { glyph: 'Diamond', secondaryGlyph: 'Ring', blur: 0.08, shadowDiffusion: 0.12, halo: 0.22, coreContrast: 0.4 } };
  const FAMILIES = { 'Mixed brand': [6, 2, 0, 5, 4, 1], 'Blue / lavender': [6, 2, 5, 1, 4, 3], 'Sage / blue': [1, 0, 2, 5, 4, 6], 'Lavender / sage': [5, 2, 0, 6, 7, 1], 'Deep blue': [3, 2, 6, 5, 4, 1] };
  const SHAPES = ['Circle', 'Ellipse', 'Diamond', 'Rounded square', 'Hexagon', 'Ring', 'Cross', 'Dash'];
  const HEX = SITE.paletteHex;
  const ORIGINAL_P = HEX.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  let P = ORIGINAL_P.map((c) => c.slice());
  const PAPER = ORIGINAL_P[8];  // neutral: colour controls never touch it
  // Colour mixing (generator VII) works on the brand anchors, by family.
  const GROUPS = ['green', 'green', 'blue', 'blue', 'blue', 'lav', 'blue', 'lav', 'neutral', 'neutral'];
  const NEIGHBORS = { green: [2, 0], blue: [0, 5], lav: [2, 0] };  // hue shift targets for -1 and +1

  // ---- Live state -----------------------------------------------------------
  const S = {};
  let BLOBS = [], clock = 0, rot = 0, colorPhase = 0, paused = false, seed = 47;
  function load(cfg) {
    const { time, rotationPhase, colorPhase: cp, blobs, paletteHex, ...rest } = cfg;
    for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, DEFAULTS, rest);
    if (blobs) BLOBS = blobs.map((b) => ({ ...b }));
    if (time != null) clock = +time;
    if (rotationPhase != null) rot = +rotationPhase;
    if (cp != null) colorPhase = +cp;
  }
  load(SITE);

  const rng = () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
  function createBlobs() {
    BLOBS = Array.from({ length: 8 }, () => ({ x: rng(), y: rng(), vx: (rng() - 0.5) * 0.22, vy: (rng() - 0.5) * 0.22, phase: rng() * 6.283, angle: rng() * 6.283, r: 0.27 + rng() * 0.18, rate: 0.5 + rng() * 0.8, weight: 0.67 + rng() * 0.33 }));
  }

  // ---- Generator maths (allocation-free port) -------------------------------
  const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const smooth = (a, b, x) => { const f = clamp((x - a) / Math.max(1e-5, b - a)); return f * f * (3 - 2 * f); };
  const wrap = (x) => x - Math.floor(x);
  function mixTo(out, a, b, t) { t = clamp(t); for (let j = 0; j < 3; j++) out[j] = a[j] + (b[j] - a[j]) * t; return out; }

  // Per-frame constants that follow from the settings.
  let K = [], KT = [], TS = [], STR1 = 1, BASE = [0, 0, 0], VIG = [0, 0, 0], W = 1, H = 1;
  function updatePalette() {
    P = ORIGINAL_P.map((c, i) => {
      const g = GROUPS[i];
      if (g === 'neutral') return c.slice();
      const shift = S[g + 'Shift'];
      const a = mixTo([0, 0, 0], c, ORIGINAL_P[NEIGHBORS[g][shift < 0 ? 0 : 1]], Math.abs(shift));
      const gray = 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2], sat = S.globalSat * S[g + 'Sat'];
      return a.map((v) => 255 * clamp((gray + (v - gray) * sat) / 255));
    });
  }
  const strength = (i) => (GROUPS[i] === 'neutral' ? 1 : S[GROUPS[i] + 'Strength']);
  function frameConstants() {
    updatePalette();
    const ids = FAMILIES[S.palette] || FAMILIES['Mixed brand'];
    K = ids.map((i) => P[i]);
    // The colour cycle slides each tide colour toward the next one in the family.
    const cycle = S.cycleAmount * (0.5 - 0.5 * Math.cos(colorPhase));
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      KT[i] = mixTo([0, 0, 0], K[i], K[n], cycle);
      TS[i] = strength(ids[i]) * (1 - cycle) + strength(ids[n]) * cycle;
    }
    STR1 = strength(ids[1]);
    const ambient = mixTo([0, 0, 0], K[4], K[5], 0.5 + S.haze * 0.3);
    BASE = mixTo([0, 0, 0], ambient, K[0], 0.34);
    VIG = mixTo([0, 0, 0], K[4], K[0], 0.16);
  }

  const active = [];
  function prepare(time) {
    const n = Math.min(S.count, BLOBS.length);
    active.length = n;
    for (let i = 0; i < n; i++) {
      const b = BLOBS[i];
      let dx = b.vx * time, dy = b.vy * time;
      if (S.motion === 'Vertical drift') { dx *= 0.18; dy = time * (0.09 + i * 0.014); }
      if (S.motion === 'Horizontal drift') { dy *= 0.18; dx = time * (0.09 + i * 0.014); }
      if (S.motion === 'Orbital drift') { dx = 0.45 * Math.cos(time * 0.4 * b.rate + b.phase); dy = 0.45 * Math.sin(time * 0.35 * b.rate + b.phase); }
      if (S.motion === 'Eddies') { dx = 0.35 * Math.sin(time * 0.5 * b.rate + b.phase) + b.vx * time * 0.4; dy = 0.35 * Math.sin(time * 0.37 * b.rate + b.phase * 2) + b.vy * time * 0.4; }
      const a = b.angle + time * 0.13 * S.deform, o = active[i] || (active[i] = {});
      o.x = wrap(b.x + dx + Math.sin(time * 0.43 * b.rate + b.phase) * 0.2 * S.irregularity);
      o.y = wrap(b.y + dy + Math.cos(time * 0.29 * b.rate + b.phase) * 0.22 * S.irregularity);
      o.ca = Math.cos(a); o.sa = Math.sin(a);
      o.r = b.r * S.scale * (1 + 0.17 * S.deform * Math.sin(time * 0.6 * b.rate + b.phase));
      o.osc = time * 0.6 + b.phase; o.weight = b.weight;
    }
  }

  const SC = [0, 0, 0], SW = [0, 0, 0, 0];
  let SL = 0;
  function sample(x, y) {
    SW[0] = SW[1] = SW[2] = SW[3] = 0;
    let light = 0;
    const ax = Math.sqrt(W / Math.max(1, H)), ay = 1 / ax;
    const stretch = S.stretch * (S.blobShape === 'Elongated' ? 1.55 : 1), sq = Math.sqrt(stretch);
    const lobed = S.blobShape === 'Organic' || S.blobShape === 'Soft clouds';
    const expo = S.blobShape === 'Soft clouds' ? 1.45 : 2.1 + (0.9 - S.edge) * 1.5;
    for (let i = 0; i < active.length; i++) {
      const b = active[i];
      const dx = (x - b.x - Math.round(x - b.x)) * ax, dy = (y - b.y - Math.round(y - b.y)) * ay;
      const u = (dx * b.ca + dy * b.sa) / stretch, v = (-dx * b.sa + dy * b.ca) * sq;
      let r = b.r;
      if (lobed) { const ang = Math.atan2(v, u); r *= 1 + S.deform * (0.24 * Math.sin(ang * 3 + b.osc) + 0.15 * Math.cos(ang * 5 - b.osc * 0.7)); }
      const g = Math.exp(-Math.pow(Math.hypot(u, v) / r, expo) * 1.6) * b.weight;
      light += g * (i % 3 === 1 ? 0.66 : 1);
      SW[i % 4] += g;
    }
    const center = Math.hypot((x - 0.5) * 2, (y - 0.5) * 2) / Math.SQRT2;
    SL = clamp((1 - Math.exp(-light * 1.9)) * S.light * (1 - S.focus * smooth(0.35, 1, center)));
    SC[0] = BASE[0]; SC[1] = BASE[1]; SC[2] = BASE[2];
    for (let i = 0; i < 4; i++) {
      const a = clamp(SW[i] * S.depth * 0.75 * S.fieldColor * TS[i]);
      if (!a) continue;
      const k = KT[i];
      for (let j = 0; j < 3; j++) {
        const c = SC[j];
        const bl = S.blend === 'Darken' ? 0.55 * Math.min(c, k[j]) + 0.45 * k[j]
          : S.blend === 'Multiply' ? c * k[j] / 255
          : S.blend === 'Screen' ? 255 - (255 - c) * (255 - k[j]) / 255 : k[j];
        SC[j] = c + (bl - c) * a;
      }
    }
    mixTo(SC, SC, K[1], SL * 0.24 * S.fieldColor * STR1);
    mixTo(SC, SC, PAPER, S.haze * 0.18);
  }

  function paletteAt(out, offset) {
    let sum = 1e-5; out[0] = out[1] = out[2] = 0;
    for (let i = 0; i < 4; i++) {
      const j = (i + offset) % 4, w = (SW[i] + 0.035) * TS[j], k = KT[j];
      sum += w; out[0] += k[0] * w; out[1] += k[1] * w; out[2] += k[2] * w;
    }
    if (sum <= 1e-5) { out[0] = K[5][0]; out[1] = K[5][1]; out[2] = K[5][2]; return; }
    out[0] /= sum; out[1] /= sum; out[2] /= sum;
  }

  // ---- WebGL ----------------------------------------------------------------
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;        // backing pixels
uniform float uStep;      // backing pixels per grid column
uniform vec2 uGrid;       // columns, rows
uniform vec2 uTex;        // cell texture size
uniform sampler2D uField, uCells;
uniform float uWin, uHalo, uCore, uCoreC, uVig, uVig0, uGrain, uGrainPx, uGrainMode;
uniform vec3 uVigCol;
uniform vec2 uGlyph;      // primary, secondary shape index
uniform vec2 uOrient;     // cos, sin of the glyph orientation
uniform vec2 uRot;        // cos, sin of the internal rotation (circle highlight)

vec4 cell(float x, float y) { return texture2D(uCells, (vec2(x, y) + 0.5) / uTex); }
float cdf(float x) { return 1.0 / (1.0 + exp(-1.702 * x)); }  // normal CDF, logistic fit
vec2 cdf2(vec2 x) { return 1.0 / (1.0 + exp(-1.702 * x)); }
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float sdHex(vec2 p, float r) {  // point up, circumradius r
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  float ir = r * 0.866025404;
  p = abs(p.yx);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * ir, k.z * ir), ir);
  return length(p) * sign(p.y);
}
// Coverage of one generator glyph path of size r under a Gaussian blur of
// deviation sig. The rounded square uses the exact separable blur of a square
// (the corner rounding sits inside the blur). The other shapes use a distance
// field, with the centre scaled to the exact blurred-slab peak so thin or small
// shapes fade under a wide blur as they do in canvas.
float shape(vec2 p, float r, float sig, float type) {
  float s = max(sig, 0.5 / uStep);
  if (abs(type - 3.0) < 0.5) {
    float a = r * 0.82;
    vec2 q = abs(p);
    vec2 c = cdf2((a - q) / s) - cdf2((-a - q) / s);
    return c.x * c.y;
  }
  float d, m;
  if (type < 2.5) { d = (abs(p.x) + abs(p.y) - r) * 0.70710678; m = r * 0.70710678; }
  else if (type < 4.5) { d = sdHex(p, r); m = r * 0.866; }
  else if (type < 5.5) { d = abs(length(p) - r * 0.78) - r * 0.145; m = r * 0.145; }
  else if (type < 6.5) { d = min(sdBox(p, vec2(r, r * 0.3)), sdBox(p, vec2(r * 0.3, r))); m = r * 0.3; }
  else { d = sdBox(p, vec2(r, r * 0.24)); m = r * 0.24; }
  float c = cdf(m / s);
  return cdf(-d / s) * (2.0 * c - 1.0) / c;
}
// Canvas createRadialGradient(g, 0, origin, R): the t of point p.
float conicT(vec2 p, vec2 g, float R) {
  vec2 w = p - g;
  float a = dot(g, g) - R * R, b = dot(w, g), c = dot(w, w);
  return (-b - sqrt(max(b * b - a * c, 0.0))) / a;
}
vec4 pm(vec3 c, float a) { a = clamp(a, 0.0, 1.0); return vec4(c * a, a); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 col = texture2D(uField, px / uRes).rgb;
  vec2 u = px / uStep;
  float bi = floor(u.x), bj = floor(u.y);
  // Painter's order of the generator: rows, then columns, then primary/secondary.
  for (int dj = -3; dj <= 3; dj++) for (int di = -3; di <= 3; di++) for (int sub = 0; sub < 2; sub++) {
    if (abs(float(dj)) > uWin || abs(float(di)) > uWin) continue;
    float i = bi + float(di), j = bj + float(dj), fs = float(sub);
    if (i < -1.0 || j < -1.0 || i > uGrid.x || j > uGrid.y) continue;
    vec2 p = u - vec2(i + 0.5 + fs * 0.5, j + 0.5 + fs * 0.5);
    float tx = ((i + 1.0) * 2.0 + fs) * 4.0, ty = j + 1.0;
    float r = cell(tx + 3.0, ty).r * 0.8;
    if (r <= 0.0) continue;
    vec4 c0 = cell(tx, ty), c1 = cell(tx + 1.0, ty), c2 = cell(tx + 2.0, ty);
    float op = c0.a, q = c1.a, df = c2.a;
    if (max(abs(p.x), abs(p.y)) > r * (1.1 + uHalo * 0.3 + 1.45 * df)) continue;
    vec2 lp = vec2(uOrient.x * p.x + uOrient.y * p.y, -uOrient.y * p.x + uOrient.x * p.y);
    float type = sub == 0 ? uGlyph.x : uGlyph.y;
    if (type < 1.5) {
      // Circle / ellipse: the generator's radial gradient, not a blurred path.
      vec2 e = type > 0.5 ? vec2(lp.x / 0.68, lp.y) : lp;
      vec2 g = uRot * r * 0.14 * q;
      float spread = r * (1.0 + df * 0.52 + uHalo * 0.14);
      if (max(abs(e.x), abs(e.y)) <= spread) {
        float t = conicT(e, g, spread), s1 = 0.17 + (1.0 - df) * 0.23;
        vec4 A = pm(c0.rgb, op), B = pm(c0.rgb, op * (0.72 + 0.27 * q)), C = pm(c1.rgb, op * (0.61 + 0.28 * q));
        vec4 D = pm(c2.rgb, op * (0.36 + uHalo * 0.25)), E = pm(c2.rgb, op * uHalo * 0.18);
        vec4 gc = t < s1 ? mix(A, B, max(t, 0.0) / s1)
                : t < 0.5 ? mix(B, C, (t - s1) / (0.5 - s1))
                : t < 0.72 ? mix(C, D, (t - 0.5) / 0.22)
                : t < 0.89 ? mix(D, E, (t - 0.72) / 0.17)
                : t < 1.0 ? mix(E, vec4(0.0), (t - 0.89) / 0.11) : vec4(0.0);
        col = col * (1.0 - gc.a) + gc.rgb;
      }
      if (sub == 0 && uCore > 0.0 && max(abs(e.x), abs(e.y)) <= r) {
        float t = clamp(conicT(e, g * 0.5, r * uCore * (1.0 + df * 0.4)), 0.0, 1.0);
        vec4 gc = mix(pm(c0.rgb, uCoreC * (0.13 + 0.77 * q)), vec4(0.0), t);
        col = col * (1.0 - gc.a) + gc.rgb;
      }
    } else {
      col = mix(col, c2.rgb, clamp(op * 0.41 * uHalo, 0.0, 1.0) * shape(lp, r * (1.0 + uHalo * 0.28), r * df * 0.47, type));
      col = mix(col, c1.rgb, op * 0.8 * shape(lp, r, r * df * 0.31, type));
      col = mix(col, c0.rgb, op * 0.82 * shape(lp, r * 0.72, r * df * 0.25, type));
      if (sub == 0 && uCore > 0.0) col = mix(col, c0.rgb, clamp(uCoreC * (0.12 + 0.78 * q), 0.0, 1.0) * shape(lp, r * uCore, r * df * 0.18, type));
    }
  }
  // Vignette: the generator's elliptical radial gradient.
  if (uVig > 0.0) {
    float d = length((px / uRes - 0.5) * 2.0) / 1.42;
    float va = d < uVig0 ? 0.0 : d < 0.74 ? (d - uVig0) / (0.74 - uVig0) * uVig * 0.22 : mix(uVig * 0.22, uVig, clamp((d - 0.74) / 0.26, 0.0, 1.0));
    col = mix(col, uVigCol, va);
  }
  // Static grain: overlay (Fine, Coarse) or soft-light (Film).
  if (uGrainMode > 0.5) {
    float n = fract(sin(dot(floor(gl_FragCoord.xy / uGrainPx), vec2(12.9898, 78.233))) * 43758.5453);
    float s = step(0.5, n);
    vec3 b = col, o;
    if (uGrainMode < 1.5) o = mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));
    else {
      vec3 D = mix(((16.0 * b - 12.0) * b + 4.0) * b, sqrt(b), step(0.25, b));
      o = s < 0.5 ? b - b * (1.0 - b) : b + (D - b);
    }
    col = mix(col, o, abs(n - 0.5) * 0.92 * uGrain);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

  const FIELD_W = 82, FIELD_H = 64;
  const instances = new Set();

  class Tides {
    constructor(host) {
      this.host = host;
      this.canvas = document.createElement('canvas');
      this.canvas.setAttribute('aria-hidden', 'true');
      this.canvas.style.cssText = 'display:block;width:100%;height:100%';
      // A shadow root keeps the canvas out of the template runtime, which
      // otherwise copies light-DOM children into its React tree.
      (host.shadowRoot || host.attachShadow({ mode: 'open' })).appendChild(this.canvas);
      const gl = this.canvas.getContext('webgl', {
        alpha: false, antialias: false, depth: false, stencil: false,
        premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power',
      });
      if (!gl || !this.initGL(gl)) { this.canvas.remove(); host.setAttribute('data-fallback', ''); return; }
      this.gl = gl;
      this.field = new Uint8ClampedArray(FIELD_W * FIELD_H * 4);  // clamped arrays round, as canvas rgba() did
      this.visible = true; this.raf = 0; this.last = 0; this.cssW = 0; this.cssH = 0;
      this.stats = { cpuMs: 0, fps: 0 };
      this.reduce = matchMedia('(prefers-reduced-motion: reduce)');
      this.tick = this.tick.bind(this);
      this.sync = () => this.schedule();
      this.ro = new ResizeObserver(() => { this.resize(); this.draw(0); });
      this.ro.observe(host);
      this.io = new IntersectionObserver((e) => { this.visible = e[e.length - 1].isIntersecting; this.schedule(); });
      this.io.observe(host);
      document.addEventListener('visibilitychange', this.sync);
      this.reduce.addEventListener?.('change', this.sync);
      this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; cancelAnimationFrame(this.raf); this.raf = 0; });
      this.canvas.addEventListener('webglcontextrestored', () => { this.lost = false; if (this.initGL(gl)) { this.resize(); this.draw(0); this.schedule(); } });
      instances.add(this);
    }

    initGL(gl) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[casi-tides]', gl.getProgramInfoLog(prog)); return false; }
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = (unit, filter) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      };
      tex(0, gl.LINEAR);
      tex(1, gl.NEAREST);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      this.u = {};
      for (const n of ['uRes', 'uStep', 'uGrid', 'uTex', 'uWin', 'uHalo', 'uCore', 'uCoreC', 'uVig', 'uVig0', 'uGrain',
        'uGrainPx', 'uGrainMode', 'uVigCol', 'uGlyph', 'uOrient', 'uRot']) this.u[n] = gl.getUniformLocation(prog, n);
      gl.uniform1i(gl.getUniformLocation(prog, 'uField'), 0);
      gl.uniform1i(gl.getUniformLocation(prog, 'uCells'), 1);
      return true;
    }

    resize() {
      const r = this.host.getBoundingClientRect();
      this.cssW = Math.max(1, r.width); this.cssH = Math.max(1, r.height);
      const cap = +this.host.getAttribute('data-max-pixels') || MAX_PIXELS;
      this.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      this.k = Math.min(this.dpr, Math.sqrt(cap / (this.cssW * this.cssH)));
      this.canvas.width = Math.max(1, Math.round(this.cssW * this.k));
      this.canvas.height = Math.max(1, Math.round(this.cssH * this.k));
      this.state = null;  // per-cell inertia restarts on a new grid, as in the generator
    }

    schedule() {
      const run = this.visible && !paused && !document.hidden && !this.reduce.matches && !this.lost && this.host.isConnected;
      if (run && !this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.tick); }
      if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    }

    tick(now) {
      this.raf = requestAnimationFrame(this.tick);
      if (this.last && now - this.last < FRAME_MS - 2) return;
      const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
      if (dt) this.stats.fps += (1 / dt - this.stats.fps) * 0.1;
      this.last = now;
      clock += dt * S.speed;
      rot += dt * S.rotation;
      colorPhase += dt * S.cycleSpeed;
      const t0 = performance.now();
      this.draw(dt);
      this.stats.cpuMs += (performance.now() - t0 - this.stats.cpuMs) * 0.1;
    }

    draw(dt) {
      const gl = this.gl;
      if (!gl || this.lost || !this.cssW) return;
      W = this.canvas.width; H = this.canvas.height;
      frameConstants();
      prepare(clock);

      // Background field, 82 x 64, upscaled bilinearly by the GPU.
      const f = this.field;
      for (let j = 0, k = 0; j < FIELD_H; j++) for (let i = 0; i < FIELD_W; i++, k += 4) {
        sample(i / (FIELD_W - 1), j / (FIELD_H - 1));
        f[k] = SC[0]; f[k + 1] = SC[1]; f[k + 2] = SC[2]; f[k + 3] = 255;
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FIELD_W, FIELD_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(f.buffer));

      // Cells: (columns + 2) x (rows + 2), primary and secondary, 4 texels each.
      const cols = Math.round(S.columns), step = W / cols, rows = Math.ceil(H / step);
      const tw = (cols + 2) * 2 * 4, th = rows + 2;
      if (!this.cells || this.cells.length !== tw * th * 4) this.cells = new Uint8ClampedArray(tw * th * 4);
      const n = (cols + 2) * (rows + 2) * 2;
      if (!this.state || this.state.length !== n) this.state = new Float32Array(n).fill(-1);
      const ease = dt > 0 && S.inertia > 0 && !paused ? 1 - Math.exp(-dt / (0.01 + S.inertia * 0.36)) : 1;
      const c = this.cells, st = this.state;
      const loc = [0, 0, 0], oth = [0, 0, 0], dark = [0, 0, 0], mid = [0, 0, 0], bright = [0, 0, 0];
      const cen = [0, 0, 0], body = [0, 0, 0], edge = [0, 0, 0];
      for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) for (let sub = 0; sub < 2; sub++) {
        const o = ((j + 1) * tw + ((i + 1) * 2 + sub) * 4) * 4;
        if (sub && S.secondary === 0) { c[o + 12] = 0; continue; }
        const x = (i + 0.5 + sub * 0.5) * step, y = (j + 0.5 + sub * 0.5) * step;
        sample(x / W, y / H);
        let l = SL;
        if (sub) {
          if (S.secondaryMode === 'Inverse') l = 1 - l;
          else if (S.secondaryMode === 'Complementary') l = clamp(l * 0.58 + SW[2] * 0.43 + SW[3] * 0.27);
        }
        const si = ((j + 1) * (cols + 2) + (i + 1)) * 2 + sub;
        if (st[si] >= 0) l = st[si] + (l - st[si]) * ease;
        st[si] = l;

        const q = smooth(0, 1, Math.pow(clamp(l), 1 / S.sensitivity));
        const d = sub ? S.secondary * (S.secondaryMin + (S.secondaryMax - S.secondaryMin) * q)
                      : S.darkSize + (S.lightSize - S.darkSize) * q;  // in columns
        const r = d * 0.5;
        const chroma = clamp((sub ? S.secondaryHue : S.hue) * S.glyphColor);
        paletteAt(loc, sub ? 2 : 0);
        paletteAt(oth, sub ? 3 : 1);
        mixTo(dark, K[4], K[0], 0.38 + chroma * 0.13);
        mixTo(dark, dark, SC, 0.18 + (1 - S.shadowContrast) * 0.6);
        mixTo(mid, K[0], oth, chroma * 0.76);
        mixTo(bright, sub ? K[2] : K[1], PAPER, 0.48);
        mixTo(bright, bright, loc, chroma * 0.25);
        if (q < 0.5) mixTo(cen, dark, mid, smooth(0, 0.5, q)); else mixTo(cen, mid, bright, smooth(0.5, 1, q));
        mixTo(body, cen, loc, chroma * 0.32);
        mixTo(edge, body, oth, chroma * 0.54);
        mixTo(edge, edge, SC, 0.24);
        const tint = clamp(S.glyphColor * 0.65);
        mixTo(cen, cen, loc, tint * 0.35);
        mixTo(body, body, loc, tint * 0.3);
        mixTo(edge, edge, oth, tint * 0.35);
        const diffusion = clamp(S.blur + (1 - q) * S.shadowDiffusion * (1 - S.blur));
        const opacity = clamp(S.contrast * ((1 - q) * S.shadowContrast * 0.75 + q * 0.94) * (sub ? 0.91 : 1));

        c[o] = cen[0]; c[o + 1] = cen[1]; c[o + 2] = cen[2]; c[o + 3] = opacity * 255;
        c[o + 4] = body[0]; c[o + 5] = body[1]; c[o + 6] = body[2]; c[o + 7] = q * 255;
        c[o + 8] = edge[0]; c[o + 9] = edge[1]; c[o + 10] = edge[2]; c[o + 11] = diffusion * 255;
        c[o + 12] = r * step < 0.15 ? 0 : r / 0.8 * 255;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c.buffer));

      // How many neighbour cells can reach a pixel (largest glyph extent).
      const reach = (rr) => rr * (1.1 + S.halo * 0.3 + 1.45);
      const win = Math.min(3, Math.max(1, Math.ceil(Math.max(
        reach(Math.max(S.darkSize, S.lightSize) / 2) - 0.5, reach(S.secondary * S.secondaryMax / 2)))));
      const shapeIndex = (name) => Math.max(0, SHAPES.indexOf(name));
      const primary = shapeIndex(S.glyph);
      const secondary = S.secondaryGlyph === 'Match primary' ? primary : shapeIndex(S.secondaryGlyph);
      const z = S.grainSize * (S.texture === 'Coarse' ? 2 : 1);
      const th0 = S.orientation * Math.PI / 180, u = this.u;

      gl.viewport(0, 0, W, H);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uStep, step);
      gl.uniform2f(u.uGrid, cols, rows);
      gl.uniform2f(u.uTex, tw, th);
      gl.uniform1f(u.uWin, win);
      gl.uniform1f(u.uHalo, S.halo);
      gl.uniform1f(u.uCore, S.core);
      gl.uniform1f(u.uCoreC, S.coreContrast);
      gl.uniform1f(u.uVig, S.vignette);
      gl.uniform1f(u.uVig0, (1 - S.vignetteWidth) * 0.7);
      gl.uniform3f(u.uVigCol, VIG[0] / 255, VIG[1] / 255, VIG[2] / 255);
      gl.uniform1f(u.uGrain, S.grain);
      gl.uniform1f(u.uGrainPx, Math.max(1, z * this.k / this.dpr));
      gl.uniform1f(u.uGrainMode, S.grain > 0 && S.texture !== 'None' ? (S.texture === 'Film' ? 2 : 1) : 0);
      gl.uniform2f(u.uGlyph, primary, secondary);
      gl.uniform2f(u.uOrient, Math.cos(th0), Math.sin(th0));
      gl.uniform2f(u.uRot, Math.cos(rot), Math.sin(rot));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    destroy() {
      instances.delete(this);
      cancelAnimationFrame(this.raf); this.raf = 0;
      this.ro?.disconnect(); this.io?.disconnect();
      document.removeEventListener('visibilitychange', this.sync);
      this.reduce?.removeEventListener?.('change', this.sync);
      // Free the context now; browsers cap live WebGL contexts per page.
      this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
      this.canvas.remove();
      this.gl = null;
    }
  }

  customElements.define('casi-tides', class extends HTMLElement {
    connectedCallback() {
      if (this._t) return;
      this.style.display = 'block';
      this._t = new Tides(this);
    }
    disconnectedCallback() {
      this._t?.destroy?.();
      this._t = null;
    }
  });

  // Small API for the ?tune panel (casi-tides-panel.js) and the console.
  const redraw = () => instances.forEach((t) => { t.state = null; t.draw(0); });
  window.CASITides = {
    settings: S, site: SITE, defaults: DEFAULTS, presets: PRESETS, families: FAMILIES, shapes: SHAPES,
    get time() { return clock; }, set time(v) { clock = +v || 0; redraw(); },
    get paused() { return paused; },
    setPaused(v) { paused = !!v; instances.forEach((t) => t.schedule()); },
    changed: redraw,
    load(cfg) { load(cfg); redraw(); },
    reset() { seed = 47; colorPhase = 0; load(SITE); redraw(); },
    applyPreset(name) { load({ ...DEFAULTS, ...PRESETS[name], preset: name }); redraw(); },
    randomize() {
      seed = Math.floor(Math.random() * 4294967295); createBlobs();
      S.deform = +(0.25 + Math.random() * 0.5).toFixed(2);
      S.irregularity = +(0.35 + Math.random() * 0.6).toFixed(2);
      redraw();
    },
    export() { return { ...S, time: clock, rotationPhase: rot, colorPhase, blobs: BLOBS, paletteHex: HEX }; },
    stats() { const t = [...instances][0]; return t ? { ...t.stats, width: t.canvas.width, height: t.canvas.height, running: !!t.raf } : null; },
  };
})();
