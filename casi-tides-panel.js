/* Tuning panel for the Home hero tides (casi-tides.js). Test branch only.
   Open http://localhost:4399/?tune to show it. Without ?tune it does nothing.

   Every control of the Chromatic tides generator drives the live hero. Changes
   stay in this browser (localStorage) across reloads until you press
   "Reset to site". "Export settings" gives the same JSON as the generator:
   paste it over SITE in casi-tides.js to make it the site default. */
(() => {
  'use strict';
  if (!new URLSearchParams(location.search).has('tune')) return;
  if (window.CASITidesPanel) return;  // the template runtime can run helmet scripts twice
  window.CASITidesPanel = true;
  const KEY = 'casi-tides-tune';

  const SCHEMA = [['Composition'], ['Preset', 'preset', 'presets'], ['Palette', 'palette', 'families'], ['Blend mode', 'blend', ['Darken', 'Normal', 'Multiply', 'Screen']], ['Atmospheric haze', 'haze', 0, 1, 0.01],
    ['Color mixing'], ['Global saturation', 'globalSat', 0, 2, 0.01], ['Field color strength', 'fieldColor', 0, 2, 0.01], ['Glyph color strength', 'glyphColor', 0, 2, 0.01], ['Color cycle amount', 'cycleAmount', 0, 1, 0.01], ['Color cycle speed', 'cycleSpeed', 0, 2, 0.01],
    ['Sage / green'], ['Green strength', 'greenStrength', 0, 2, 0.01], ['Green saturation', 'greenSat', 0, 2, 0.01], ['Green hue shift', 'greenShift', -1, 1, 0.01],
    ['Blue / navy'], ['Blue strength', 'blueStrength', 0, 2, 0.01], ['Blue saturation', 'blueSat', 0, 2, 0.01], ['Blue hue shift', 'blueShift', -1, 1, 0.01],
    ['Lavender / slate'], ['Lavender strength', 'lavStrength', 0, 2, 0.01], ['Lavender saturation', 'lavSat', 0, 2, 0.01], ['Lavender hue shift', 'lavShift', -1, 1, 0.01],
    ['Organic light field'], ['Motion behavior', 'motion', ['Free drift', 'Vertical drift', 'Horizontal drift', 'Orbital drift', 'Eddies']], ['Field shape', 'blobShape', ['Organic', 'Elliptical', 'Soft clouds', 'Elongated']], ['Light speed', 'speed', 0, 4, 0.01], ['Number of blobs', 'count', 1, 8, 1], ['Blob scale', 'scale', 0.3, 1.8, 0.01], ['Shape deformation', 'deform', 0, 1, 0.01], ['Path irregularity', 'irregularity', 0, 1, 0.01], ['Blob elongation', 'stretch', 0.7, 2.5, 0.01], ['Field softness', 'edge', 0.05, 1, 0.01], ['Color depth', 'depth', 0, 1, 0.01], ['Light intensity', 'light', 0, 1.5, 0.01],
    ['Optical response'], ['Hue variation', 'hue', 0, 1, 0.01], ['Light-state diffusion', 'blur', 0, 1, 0.01], ['Shadow-state diffusion', 'shadowDiffusion', 0, 1, 0.01], ['Shadow persistence', 'shadowContrast', 0, 1, 0.01], ['Chromatic halo', 'halo', 0, 1, 0.01], ['Overall contrast', 'contrast', 0, 1, 0.01], ['Light sensitivity', 'sensitivity', 0.3, 3, 0.05], ['Response inertia', 'inertia', 0, 1, 0.01], ['Internal rotation', 'rotation', 0, 2, 0.01],
    ['Fixed geometry'], ['Primary glyph', 'glyph', 'shapes'], ['Interstitial glyph', 'secondaryGlyph', 'shapes+'], ['Glyph orientation', 'orientation', 0, 180, 1], ['Columns', 'columns', 3, 28, 1], ['Shadow diameter', 'darkSize', 0.2, 1.2, 0.01], ['Illuminated diameter', 'lightSize', 0.3, 1.4, 0.01], ['Core diameter', 'core', 0, 0.85, 0.01], ['Core contrast', 'coreContrast', 0, 1, 0.01],
    ['Interstitial response'], ['Response mode', 'secondaryMode', ['Complementary', 'Shared', 'Inverse']], ['Base diameter', 'secondary', 0, 0.7, 0.01], ['Minimum expansion', 'secondaryMin', 0.2, 1, 0.01], ['Maximum expansion', 'secondaryMax', 1, 2, 0.01], ['Interstitial hue shift', 'secondaryHue', 0, 1, 0.01],
    ['Perimeter and texture'], ['Vignette strength', 'vignette', 0, 0.75, 0.01], ['Vignette spread', 'vignetteWidth', 0.1, 1, 0.01], ['Central light focus', 'focus', 0, 0.8, 0.01], ['Grain style', 'texture', ['Fine', 'Film', 'Coarse', 'None']], ['Grain amount', 'grain', 0, 0.5, 0.01], ['Grain size', 'grainSize', 0.5, 3, 0.5]];

  const CSS = `
:host{all:initial}
.p{position:fixed;top:84px;right:16px;z-index:2147483000;width:300px;max-height:calc(100vh - 100px);display:flex;flex-direction:column;
  background:rgba(25,26,32,.92);color:#dedee5;font:12px/1.35 system-ui,sans-serif;border:1px solid #ffffff26;border-radius:10px;
  box-shadow:0 8px 30px #0005;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.p.min .body,.p.min .bar2{display:none}
.head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #ffffff1a}
.head b{flex:1;font-size:12px;letter-spacing:.04em}
.stats{color:#a4b6b6;font-variant-numeric:tabular-nums}
.bar,.bar2{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px}
.bar2{padding-top:0}
.bar2[hidden]{display:none}
.err{color:#e8a0a0;align-self:center}
button,select{background:#282a32;color:inherit;border:1px solid #ffffff26;border-radius:5px;padding:6px 8px;font:inherit;cursor:pointer}
button:hover{border-color:#ffffff55}
.body{overflow:auto;padding:0 12px 12px;overscroll-behavior:contain}
h3{font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#999;border-top:1px solid #ffffff20;padding-top:10px;margin:12px 0 6px}
.c{display:flex;flex-direction:column;gap:3px;margin:7px 0}
label{display:flex;justify-content:space-between}
label span{color:#a4b6b6;font-variant-numeric:tabular-nums}
input{width:100%;accent-color:#a4b6b6;margin:0}
select{width:100%}
textarea{width:calc(100% - 24px);margin:0 12px 12px;height:140px;background:#24252c;color:#fff;border:1px solid #ffffff26;border-radius:5px;font:11px ui-monospace,monospace}
`;

  function start() {
    const T = window.CASITides;
    if (!T) return;

    try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved) T.load(saved); } catch (e) { /* storage blocked */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(T.export())); } catch (e) { /* storage blocked */ } };

    const host = document.createElement('div');
    host.setAttribute('data-native-scroll', '');  // casi-desktop-scroll leaves the panel's wheel alone
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div class="p"><div class="head"><b>TIDES</b><span class="stats"></span><button data-a="min">–</button></div>
      <div class="bar"><button data-a="pause"></button><button data-a="random">Randomize motion</button><button data-a="reset">Reset to site</button></div>
      <div class="bar2"><button data-a="export">Export settings</button><button data-a="copy">Copy JSON</button><button data-a="import">Import JSON</button></div>
      <textarea hidden readonly></textarea><div class="bar2 imp" hidden><button data-a="apply">Apply pasted JSON</button><span class="err"></span></div><div class="body"></div></div>`;
    document.documentElement.appendChild(host);
    const $ = (s) => root.querySelector(s);
    const panel = $('.p'), body = $('.body'), out = $('textarea'), pauseBtn = $('[data-a="pause"]');

    const options = (src) => src === 'presets' ? Object.keys(T.presets) : src === 'families' ? Object.keys(T.families)
      : src === 'shapes' ? T.shapes : src === 'shapes+' ? ['Match primary', ...T.shapes] : src;
    let saveTimer = 0;
    const changed = () => { T.changed(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 250); if (!out.hidden && imp.hidden) showExport(); };

    function build() {
      body.textContent = '';
      const S = T.settings;
      for (const [label, key, a, b, step] of SCHEMA) {
        if (!key) { const h = document.createElement('h3'); h.textContent = label; body.append(h); continue; }
        const d = document.createElement('div'); d.className = 'c';
        const l = document.createElement('label'); l.textContent = label; d.append(l);
        if (typeof a === 'string' || Array.isArray(a)) {
          const sel = document.createElement('select');
          options(a).forEach((v) => sel.add(new Option(v, v)));
          sel.value = S[key];
          sel.onchange = () => {
            if (key === 'preset') { T.applyPreset(sel.value); build(); changed(); return; }
            S[key] = sel.value; changed();
          };
          d.append(sel);
        } else {
          const v = document.createElement('span'); v.textContent = S[key]; l.append(v);
          const r = document.createElement('input');
          Object.assign(r, { type: 'range', min: a, max: b, step, value: S[key] });
          r.oninput = () => { S[key] = +r.value; v.textContent = r.value; changed(); };
          d.append(r);
        }
        body.append(d);
      }
    }

    const imp = $('.imp'), err = $('.err');
    function showExport() { imp.hidden = true; out.readOnly = true; out.hidden = false; out.value = JSON.stringify(T.export(), null, 2); }
    const syncPause = () => { pauseBtn.textContent = T.paused ? 'Play' : 'Pause'; };
    root.addEventListener('click', (e) => {
      const a = e.target.closest('button')?.dataset.a;
      if (a === 'min') { panel.classList.toggle('min'); e.target.textContent = panel.classList.contains('min') ? '+' : '–'; }
      if (a === 'pause') { T.setPaused(!T.paused); syncPause(); }
      if (a === 'random') { T.randomize(); build(); changed(); }
      if (a === 'reset') { try { localStorage.removeItem(KEY); } catch (err) { /* storage blocked */ } T.reset(); build(); if (!out.hidden && imp.hidden) showExport(); }
      if (a === 'export') { if (out.hidden || !imp.hidden) showExport(); else out.hidden = true; }
      if (a === 'import') {
        if (!imp.hidden) { imp.hidden = true; out.hidden = true; return; }
        imp.hidden = false; err.textContent = ''; out.readOnly = false; out.hidden = false;
        out.value = ''; out.placeholder = 'Paste an "Export settings" JSON from a Chromatic tides generator'; out.focus();
      }
      if (a === 'apply') {
        try { T.load(JSON.parse(out.value)); build(); changed(); imp.hidden = true; out.hidden = true; }
        catch (x) { err.textContent = 'Not valid JSON'; }
      }
      if (a === 'copy') {
        const text = JSON.stringify(T.export(), null, 2);
        navigator.clipboard?.writeText(text).then(() => { e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy JSON'; }, 1200); },
          () => { showExport(); out.select(); });
      }
    });

    const stats = $('.stats');
    setInterval(() => {
      const s = T.stats();
      stats.textContent = !s ? 'no hero' : s.running ? `${s.fps.toFixed(0)} fps · ${s.cpuMs.toFixed(1)} ms CPU · ${s.width}×${s.height}` : `stopped · ${s.width}×${s.height}`;
    }, 500);

    syncPause();
    build();
  }

  if (window.CASITides) start(); else addEventListener('DOMContentLoaded', start, { once: true });
})();
