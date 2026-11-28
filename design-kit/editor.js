(() => {
  'use strict';
  const payload = JSON.parse(document.getElementById('preview-payload').textContent);
  const embedded = JSON.parse(document.getElementById('design-state').textContent);
  const defaults = payload.defaults;
  const copy = value => JSON.parse(JSON.stringify(value));
  const $ = id => document.getElementById(id);
  const colorKeys = ['accent', 'background', 'surface', 'text', 'muted', 'border', 'run', 'strength'];
  const textKeys = ['name', 'creator', 'heroTitle', 'tagline', 'projectIntro', 'projectDescription', 'bio', 'projectStory'];
  const fonts = { sans: 'Arial, Helvetica, sans-serif', mono: '"Courier New", monospace', serif: 'Georgia, "Times New Roman", serif' };
  const pages = ['home', 'guest', 'login', 'admin-discover', 'studio', 'saved', 'design', 'ai'];
  const imageOK = value => typeof value === 'string' && value.length <= 9000000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
  function normalize(input) {
    if (!input || typeof input !== 'object' || input.version !== 1) throw new Error('Choose a Zimo design-settings JSON file.');
    const out = copy(defaults);
    out.exportId = typeof input.exportId === 'string' ? input.exportId.slice(0, 80) : defaults.exportId;
    for (const key of colorKeys) if (/^#[0-9a-f]{6}$/i.test(input.colors?.[key] || '')) out.colors[key] = input.colors[key];
    for (const key of textKeys) if (typeof input.text?.[key] === 'string') out.text[key] = input.text[key].slice(0, key === 'name' ? 32 : key === 'creator' ? 32 : 1200);
    if (!out.text.name.trim()) out.text.name = defaults.text.name;
    if (!out.text.creator.trim()) out.text.creator = defaults.text.creator;
    for (const key of ['bodyFont', 'headingFont']) if (Object.hasOwn(fonts, input[key])) out[key] = input[key];
    out.logo = imageOK(input.logo) ? input.logo : '';
    out.portrait = imageOK(input.portrait) ? input.portrait : '';
    out.logoSize = Math.max(24, Math.min(70, Number(input.logoSize) || 38));
    out.radius = Math.max(0, Math.min(24, Number(input.radius) || 0));
    out.motion = typeof input.motion === 'boolean' ? input.motion : true;
    out.swatches = {};
    for (const [key, value] of Object.entries(input.swatches || {})) if (payload.palette.includes(key) && /^#[0-9a-f]{6}$/i.test(String(value))) out.swatches[key] = value;
    return out;
  }
  const storageKey = `zimo-design-kit:${embedded.exportId || 'original'}`;
  let state = normalize(embedded);
  try { const saved = localStorage.getItem(storageKey); if (saved) state = normalize(JSON.parse(saved)); } catch { /* The downloaded HTML remains usable when local storage is unavailable. */ }
  let currentPage = 'home';
  let frameReady = false;
  let toastTimer;
  function notify(message) { $('notice').textContent = message; $('notice').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('notice').hidden = true, 5500); }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); $('save-status').textContent = 'Saved on this device'; }
    catch { $('save-status').textContent = 'Use Download HTML to keep your changes'; }
  }
  function rgb(hex) { return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)); }
  function mix(a, b, weight) { return '#' + rgb(a).map((value, index) => Math.round(value * weight + rgb(b)[index] * (1 - weight)).toString(16).padStart(2, '0')).join(''); }
  function luminance(hex) { const [r,g,b] = rgb(hex); return (r * .2126 + g * .7152 + b * .0722) / 255; }
  function autoColor(original) {
    if (state.swatches[original]) return state.swatches[original];
    const exact = { '#d5f36b': 'accent', '#0c0d0f': 'background', '#090a0b': 'background', '#090b09': 'background', '#17191c': 'surface', '#f3f1e9': 'text', '#e6e8e2': 'text', '#9ba1a8': 'muted', '#303337': 'border', '#94bcff': 'run', '#eabb88': 'strength' };
    if (exact[original]) return state.colors[exact[original]];
    const [r,g,b] = rgb(original), light = luminance(original), spread = Math.max(r,g,b) - Math.min(r,g,b);
    if (g > b * 1.25 && r > b * 1.1 && g >= r * .94) {
      if (state.colors.accent === defaults.colors.accent) return original;
      return light < .45 ? mix(state.colors.accent, state.colors.background, Math.min(.4, light * .6)) : mix(state.colors.accent, '#ffffff', Math.min(1, light / .8));
    }
    if (spread < 30 && light > .03 && light < .18) {
      const key = light < .07 ? 'background' : 'surface';
      return state.colors[key] === defaults.colors[key] ? original : mix(state.colors[key], state.colors.background, .8);
    }
    if (spread < 35 && light >= .6) {
      const key = light > .82 ? 'text' : 'muted';
      return state.colors[key] === defaults.colors[key] ? original : state.colors[key];
    }
    return original;
  }
  function markSvg(color) { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>Zimo sound mark</title><g fill="${color}" transform="rotate(-12 32 32)"><rect x="14" y="22" width="7" height="22" rx="3.5"/><rect x="24" y="13" width="7" height="38" rx="3.5"/><rect x="34" y="20" width="7" height="27" rx="3.5"/><rect x="44" y="27" width="7" height="15" rx="3.5"/></g></svg>`; }
  function logoUrl() { return state.logo || 'data:image/svg+xml;base64,' + btoa(markSvg(state.colors.accent)); }
  function css() {
    const c = { ...state.colors, accent: autoColor('#d5f36b'), background: autoColor('#090b09'), surface: autoColor('#17191c'), text: autoColor('#f3f1e9'), muted: autoColor('#9ba1a8'), border: autoColor('#303337'), run: autoColor('#94bcff'), strength: autoColor('#eabb88') };
    const vars = payload.palette.map(hex => `--z-c-${hex.slice(1)}:${autoColor(hex)}`).join(';');
    return `:root{${vars};--z-logo:url("${logoUrl()}");--z-logo-size:${state.logoSize}px;--z-run:${c.run};--z-strength:${c.strength}}
      html,body{background:${c.background}!important;color:${c.text}!important;font-family:${fonts[state.bodyFont]}!important}
      .lp,.app-shell,.design-lab,.ai-page{font-family:${fonts[state.bodyFont]}!important;--ai-text:${c.text}!important;--ai-subtle:${c.muted}!important;--ai-line:${c.border}!important;--ai-panel:${c.surface}!important;--ai-accent:${c.accent}!important;--paper:${c.background}!important;--surface:${c.surface}!important;--surface-raised:${mix(c.surface, c.text, .92)}!important;--sidebar:${mix(c.surface,c.background,.5)}!important;--ink:${c.text}!important;--muted:${c.muted}!important;--line:${c.border}!important;--accent:${c.accent}!important;--green:${c.accent}!important;--orange:${c.accent}!important;--accent-hover:${mix(c.accent,'#ffffff',.8)}!important;--accent-soft:${mix(c.accent,c.background,.13)}!important;--accent-line:${mix(c.accent,c.background,.4)}!important;--accent-ink:${c.background}!important;--lp-bg:${c.background}!important;--lp-fg:${c.text}!important;--lp-acid:${c.accent}!important;--lp-muted:${c.muted}!important;--lp-line:${c.border}!important;--zt-lime:${c.accent}!important;--font-sans:${fonts[state.bodyFont]}!important;--font-display:${fonts[state.headingFont]}!important}
      .lp-sound:has(.lp-moment-tabs button:first-child[aria-pressed="true"]){--sample-accent:${c.run}!important}.lp-sound:has(.lp-moment-tabs button:nth-child(2)[aria-pressed="true"]){--sample-accent:${c.strength}!important}
      h1,h2,h3,.lp-hero-copy h1,.lp-hero-copy h1 em{font-family:${fonts[state.headingFont]}!important}
      .lp-hero-copy>p{white-space:pre-line}.lp-hero-copy h1{font-size:clamp(42px,7.2vw,108px)}
      .lp-brand-bars,.brand-symbol{background-image:var(--z-logo);background-size:contain;background-position:center;background-repeat:no-repeat;width:var(--z-logo-size)!important;height:var(--z-logo-size)!important;min-width:var(--z-logo-size);transform:none!important;display:inline-flex!important}
      .lp-brand-bars>i,.brand-symbol>span{visibility:hidden}.admin-login-brand::before{content:"";display:block;background:var(--z-logo) center/contain no-repeat;width:var(--z-logo-size);height:var(--z-logo-size)}
      .scene-run{background:${mix(c.run,c.background,.17)}!important;color:${c.text}!important}.scene-strength{background:${mix(c.strength,c.background,.17)}!important;color:${c.text}!important}
      .scene-card,.session-card,.library-card,.saved-card,.mu-collection,.admin-login-form input,.admin-login-form button,.primary,.secondary{border-radius:${state.radius}px!important}
      .design-has-portrait>div:not(.lp-portrait-tag),.design-has-portrait>.lp-portrait-cross{display:none}.design-portrait{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.lp-portrait-tag{z-index:2}
      ${state.motion ? '' : '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}.lp-reveal{opacity:1!important;transform:none!important}'}
    `;
  }
  function pushDesign() { if (frameReady) $('preview').contentWindow.postMessage({ type: 'zimo-design-update', css: css(), text: state.text, portrait: state.portrait }, '*'); }
  function changed() { save(); pushDesign(); $('logo-preview').src = logoUrl(); $('portrait-preview').src = state.portrait || ''; $('portrait-preview').hidden = !state.portrait; }
  function hydrateControls() {
    for (const key of colorKeys) { $(`color-${key}`).value = state.colors[key]; $(`hex-${key}`).value = state.colors[key]; }
    for (const key of textKeys) $(`text-${key}`).value = state.text[key];
    for (const key of ['bodyFont','headingFont','logoSize','radius']) $(key).value = state[key];
    $('motion').checked = state.motion;
    $('logo-preview').src = logoUrl(); $('portrait-preview').hidden = !state.portrait; $('portrait-preview').src = state.portrait || '';
    document.querySelectorAll('[data-swatch]').forEach(input => input.value = autoColor(input.dataset.swatch));
  }
  function rebuildFrame() {
    frameReady = false;
    const safeJs = payload.js.replace(/<\/script/gi, '<\\/script');
    const safeCss = payload.css.replace(/<\/style/gi, '<\\/style');
    $('preview').srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zimo design preview</title><style>${safeCss}</style></head><body><div id="root"></div><script>${safeJs}<\/script></body></html>`;
  }
  function download(blob, name) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1500); }
  function exportColors() {
    const palette = { kind: 'zimo-color-palette', version: 1, projectName: state.text.name, colors: copy(state.colors), swatches: copy(state.swatches) };
    download(new Blob([JSON.stringify(palette,null,2)], {type:'application/json'}), 'zimo-colors.json');
    notify('Color file downloaded. Send zimo-colors.json back to share your palette.');
  }
  async function importColors(file) {
    if (!file) return;
    if (file.size > 100000) throw new Error('Choose a color file smaller than 100 KB.');
    const palette = JSON.parse(await file.text());
    const validObject = value => value && typeof value === 'object' && !Array.isArray(value);
    if (palette?.kind !== 'zimo-color-palette' || palette.version !== 1 || !validObject(palette.colors) || !validObject(palette.swatches)) throw new Error('Choose a zimo-colors.json file made with Save colors.');
    const colors = {}, swatches = {};
    for (const key of colorKeys) {
      if (typeof palette.colors[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(palette.colors[key])) throw new Error('The color file contains an invalid color.');
      colors[key] = palette.colors[key];
    }
    for (const [key,value] of Object.entries(palette.swatches)) {
      if (!payload.palette.includes(key) || typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error('The color file contains an unsupported detailed color.');
      swatches[key] = value;
    }
    state.colors = colors; state.swatches = swatches;
    hydrateControls(); changed();
    notify('Colors restored. Your text, fonts and images are unchanged.');
  }
  function exportHtml() {
    const next = copy(state); next.exportId = `export-${Date.now()}`;
    const doc = document.documentElement.cloneNode(true);
    doc.querySelector('#design-state').textContent = JSON.stringify(next).replace(/</g,'\\u003c');
    doc.querySelector('#preview').removeAttribute('srcdoc');
    doc.querySelector('#notice').setAttribute('hidden','');
    // Uploaded music remains in device storage; this shareable file embeds design and images only.
    download(new Blob(['<!doctype html>\n' + doc.outerHTML], {type:'text/html;charset=utf-8'}), 'Zimo-Design-Studio-custom.html');
    notify('HTML downloaded with your colors, text and images. Send music files separately.');
  }
  async function readImage(file, type) {
    if (!file) return;
    if (!/\.(png|jpe?g|webp|svg)$/i.test(file.name)) throw new Error('Choose PNG, JPG, WebP or SVG.');
    if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image smaller than 8 MB.');
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve,reject) => { image.onload = resolve; image.onerror = () => reject(new Error('This image could not be opened.')); image.src = url; });
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 80000000) throw new Error('Choose an image with smaller dimensions.');
      const scale = Math.min(1, (type === 'logo' ? 1024 : 1400) / Math.max(image.naturalWidth,image.naturalHeight));
      const canvas = document.createElement('canvas'); canvas.width = Math.max(1,Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1,Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d'); context.drawImage(image,0,0,canvas.width,canvas.height);
      state[type] = canvas.toDataURL(type === 'logo' ? 'image/png' : 'image/jpeg',.9);
      changed(); hydrateControls(); notify(`${type === 'logo' ? 'Logo' : 'Portrait'} updated. It will be included in your downloaded HTML.`);
    } finally { URL.revokeObjectURL(url); }
  }
  window.addEventListener('message',event => {
    if (event.source !== $('preview').contentWindow) return;
    if (event.data?.type === 'zimo-preview-ready') {
      frameReady = true; pushDesign();
      if (currentPage !== 'home') $('preview').contentWindow.postMessage({type:'zimo-preview-navigate',page:currentPage},'*');
    }
    if (event.data?.type === 'zimo-preview-page') {
      const page = event.data.page;
      if (pages.includes(page)) { currentPage = page; $('page').value = page; }
    }
  });
  for (const key of colorKeys) {
    $(`color-${key}`).addEventListener('input',event => { state.colors[key] = event.target.value; $(`hex-${key}`).value = event.target.value; changed(); });
    $(`hex-${key}`).addEventListener('change',event => { if (/^#[0-9a-f]{6}$/i.test(event.target.value)) { state.colors[key] = event.target.value; $(`color-${key}`).value = event.target.value; changed(); } else { event.target.value = state.colors[key]; notify('Use a six-digit hex color, such as #D5F36B.'); } });
  }
  for (const key of textKeys) $(`text-${key}`).addEventListener('input',event => { state.text[key] = event.target.value; changed(); });
  for (const key of ['bodyFont','headingFont']) $(key).addEventListener('change',event => { state[key] = event.target.value; changed(); });
  for (const key of ['logoSize','radius']) $(key).addEventListener('input',event => { state[key] = Number(event.target.value); changed(); });
  $('motion').addEventListener('change',event => { state.motion = event.target.checked; changed(); });
  for (const type of ['logo','portrait']) {
    $(`upload-${type}`).addEventListener('change',event => { readImage(event.target.files[0],type).catch(error=>notify(error.message)); event.target.value=''; });
    $(`reset-${type}`).addEventListener('click',()=>{ state[type]=''; changed(); hydrateControls(); });
  }
  $('page').addEventListener('change',event=>{currentPage=event.target.value;$('preview').contentWindow.postMessage({type:'zimo-preview-navigate',page:currentPage},'*');});
  document.querySelectorAll('[data-width]').forEach(button=>button.addEventListener('click',()=>{
    $('preview').style.width = button.dataset.width === 'full' ? '100%' : `${button.dataset.width}px`;
    document.querySelectorAll('[data-width]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  }));
  document.querySelectorAll('[data-preset]').forEach(button=>button.addEventListener('click',()=>{
    const preset = payload.presets[button.dataset.preset]; state.colors={...defaults.colors,...preset}; state.swatches={}; hydrateControls(); changed();
  }));
  $('all-swatches').replaceChildren();
  for (const hex of payload.palette) {
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='color';input.dataset.swatch=hex;input.value=autoColor(hex);input.setAttribute('aria-label',`Original color ${hex}`);
    input.addEventListener('input',()=>{state.swatches[hex]=input.value;changed();});
    label.append(input,document.createTextNode(hex));$('all-swatches').append(label);
  }
  $('reset-swatches').addEventListener('click',()=>{state.swatches={};hydrateControls();changed();});
  $('reset-colors').addEventListener('click',()=>{
    state.colors = copy(defaults.colors); state.swatches = {};
    hydrateControls(); changed();
    notify('Default colors restored. Your text, fonts and images are unchanged.');
  });
  $('save-colors').addEventListener('click',exportColors);
  $('import-colors').addEventListener('change',event=>{
    const file = event.target.files[0]; event.target.value = '';
    importColors(file).catch(error=>notify(error instanceof SyntaxError ? 'This file is not valid JSON. Choose your saved zimo-colors.json file.' : error.message));
  });
  $('download-html').addEventListener('click',exportHtml);
  $('download-json').addEventListener('click',()=>{download(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'zimo-design-settings.json');notify('Design settings downloaded.');});
  $('import-json').addEventListener('change',async event=>{
    const file=event.target.files[0];event.target.value='';if(!file)return;
    try{if(file.size>20000000)throw new Error('This settings file is too large.');state=normalize(JSON.parse(await file.text()));hydrateControls();changed();rebuildFrame();notify('Design settings imported.');}catch(error){notify(error.message);}
  });
  $('download-logo').addEventListener('click',()=>download(new Blob([markSvg(state.colors.accent)],{type:'image/svg+xml'}),'zimo-logo-mark.svg'));
  $('toggle-editor').addEventListener('click',()=>{const hidden=document.body.classList.toggle('hide-editor');$('toggle-editor').textContent=hidden?'Show editor':'Hide editor';});
  $('reset-all').addEventListener('click',()=>{if(!confirm('Reset the design? Download your current HTML first if you want to keep it.'))return;state=copy(defaults);hydrateControls();changed();rebuildFrame();notify('Design reset. Uploaded music is unchanged.');});
  $('open-music').addEventListener('click',()=>{currentPage='studio';$('page').value='studio';$('preview').contentWindow.postMessage({type:'zimo-preview-navigate',page:'studio'},'*');});
  hydrateControls(); save(); rebuildFrame();
})();
