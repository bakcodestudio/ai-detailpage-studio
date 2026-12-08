/* 섹션 → 포토샵(PSD) 파일
   레이어 구성(아래→위): 배경 · 장식 / 사진(사진마다 1개) / 텍스트(편집 가능한 문자 레이어)
   렌더링 창(exporter.js)에서 세 번 캡처해 레이어를 나눈다:
     A 전체   → 합성(미리보기) 이미지
     B 글자 숨김 → 사진 레이어를 잘라냄
     C 글자·사진 숨김 → 배경 레이어
     D 글자만(투명 배경) → 텍스트 레이어 픽셀 */
const { nativeImage } = require("electron");
const { writePsd } = require("ag-psd");

// 페이지 안에서 실행: 텍스트 블록 · 사진 위치 수집 (섹션 기준 CSS px)
const COLLECT = `(top, idx) => {
  const sec = document.querySelectorAll('[data-sheet]')[idx];
  const sr = sec.getBoundingClientRect();
  const oy = sr.top, ox = sr.left;
  const isBlock = el => { const d = getComputedStyle(el).display; return !d.startsWith('inline') || d === 'inline-block' || d === 'inline-flex'; };
  const blockOf = n => { let e = n.parentElement; while (e && e !== sec && !isBlock(e)) e = e.parentElement; return e; };
  const visible = el => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0; };
  // 1) 글자 블록
  const tw = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
  const blocks = new Map();
  for (let n; (n = tw.nextNode());) {
    if (!n.nodeValue.trim()) continue;
    const p = n.parentElement; if (!p || !visible(p) || p.closest('svg,style,script')) continue;
    const b = blockOf(n); if (!b) continue;
    if (!blocks.has(b)) blocks.set(b, []);
    blocks.get(b).push(n);
  }
  const rgb = c => { const m = c.match(/[\\d.]+/g) || [0, 0, 0, 1]; return { r: +m[0], g: +m[1], b: +m[2], a: m[3] == null ? 1 : +m[3] }; };
  const texts = [];
  let k = 0;
  for (const [b, nodes] of blocks) {
    b.setAttribute('data-tx', k);
    const bs = getComputedStyle(b);
    let text = '', runs = [], lastTop = null, L = 1e9, T = 1e9, R = -1e9, B = -1e9, firstRect = null;
    const range = document.createRange();
    const pushRun = (st, len) => { const r = runs[runs.length - 1]; if (r && r.key === st.key) r.len += len; else runs.push({ ...st, len }); };
    for (const n of nodes) {
      const p = n.parentElement, s = getComputedStyle(p);
      const fs = parseFloat(s.fontSize), ls = s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing);
      const c = rgb(s.webkitTextFillColor && s.webkitTextFillColor !== s.color && !/rgba\\(0, 0, 0, 0\\)/.test(s.webkitTextFillColor) ? s.webkitTextFillColor : s.color);
      const st = { family: s.fontFamily, weight: +s.fontWeight || 400, italic: s.fontStyle === 'italic', size: fs, color: c, track: fs ? ls / fs * 1000 : 0, lh: s.lineHeight === 'normal' ? fs * 1.4 : parseFloat(s.lineHeight), upper: s.textTransform === 'uppercase' };
      st.key = [st.family, st.weight, st.italic, st.size, c.r, c.g, c.b, c.a, st.track].join('|');
      const v = n.nodeValue;
      for (let i = 0; i < v.length; i++) {
        let ch = v[i];
        if (/[\\s]/.test(ch)) ch = ' ';
        range.setStart(n, i); range.setEnd(n, i + 1);
        const rr = range.getClientRects()[0];
        if (!rr || rr.width === 0 && ch === ' ') { if (ch === ' ' && text && !text.endsWith(' ') && !text.endsWith('\\r')) { text += ' '; pushRun(st, 1); } continue; }
        if (ch === ' ' && (text === '' || text.endsWith(' ') || text.endsWith('\\r'))) continue;
        if (lastTop != null && rr.top > lastTop + st.size * 0.6) {
          if (text.endsWith(' ')) { text = text.slice(0, -1); runs[runs.length - 1].len--; }
          text += '\\r'; pushRun(st, 1);
          if (ch === ' ') { lastTop = rr.top; continue; }
        }
        if (lastTop == null || rr.top > lastTop + st.size * 0.6) lastTop = rr.top;
        if (!firstRect) firstRect = { top: rr.top, h: rr.height };
        if (st.upper) ch = ch.toUpperCase();
        text += ch; pushRun(st, 1);
        L = Math.min(L, rr.left); T = Math.min(T, rr.top); R = Math.max(R, rr.right); B = Math.max(B, rr.bottom);
      }
    }
    text = text.replace(/\\s+$/, '');
    if (!text || !firstRect) { b.removeAttribute('data-tx'); continue; }
    let tot = 0; runs = runs.filter(r => r.len > 0).map(r => { delete r.key; return r; });
    for (const r of runs) tot += r.len; if (tot > text.length) runs[runs.length - 1].len -= tot - text.length;
    const align = bs.textAlign === 'center' ? 'center' : (bs.textAlign === 'right' || bs.textAlign === 'end') ? 'right' : 'left';
    const br = b.getBoundingClientRect();
    texts.push({ id: k, text, runs, align,
      x: (align === 'center' ? (L + R) / 2 : align === 'right' ? R : L) - ox,
      baseline: firstRect.top + firstRect.h * 0.8 - oy,
      box: { x: L - ox, y: T - oy, w: R - L, h: B - T }, blockX: br.left - ox, blockW: br.width });
    k++;
  }
  // 2) 사진
  const photos = [...sec.querySelectorAll('.pic')].filter(p => p.querySelector('img') && visible(p)).map((p, i) => {
    p.setAttribute('data-ph', i); const r = p.getBoundingClientRect();
    return { id: i, x: r.left - ox, y: r.top - oy, w: r.width, h: r.height };
  });
  return JSON.stringify({ texts, photos, width: sr.width, height: sr.height });
}`;

const CSS = `
html.__nt [data-tx], html.__nt [data-tx] *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}
html.__np [data-ph]{visibility:hidden!important}
html.__to, html.__to body, html.__to *, html.__to *::before, html.__to *::after{background:transparent!important;border-color:transparent!important;box-shadow:none!important;outline-color:transparent!important;-webkit-text-fill-color:transparent!important}
html.__to [data-tx], html.__to [data-tx] *{-webkit-text-fill-color:currentColor!important}
html.__to img, html.__to svg, html.__to video, html.__to canvas{visibility:hidden!important}
html.__to [data-tx]::before, html.__to [data-tx]::after, html.__to [data-tx] *::before, html.__to [data-tx] *::after{-webkit-text-fill-color:transparent!important}`;

// 웹폰트 이름 → 포토샵 PostScript 이름 (설치된 폰트와 맞으면 그대로, 없으면 포토샵이 대체 폰트 안내)
const WN = { 100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black" };
function psName(family, weight, italic) {
  const f = String(family || "").split(",")[0].replace(/["']/g, "").trim() || "Pretendard";
  const w = WN[Math.round((weight || 400) / 100) * 100] || "Regular";
  const base = f.replace(/\s+/g, "");
  return `${base}-${w === "Regular" && italic ? "Italic" : w + (italic ? "Italic" : "")}`;
}
const fam = f => String(f || "").split(",")[0].replace(/["']/g, "").trim();

// PNG(base64) → 잘라낸 RGBA 픽셀
function pixels(img, rect) {
  const sz = img.getSize();
  const x = Math.max(0, Math.floor(rect.x)), y = Math.max(0, Math.floor(rect.y));
  const w = Math.min(sz.width - x, Math.ceil(rect.w)), h = Math.min(sz.height - y, Math.ceil(rect.h));
  if (w <= 0 || h <= 0) return null;
  const c = (x === 0 && y === 0 && w === sz.width && h === sz.height) ? img : img.crop({ x, y, width: w, height: h });
  const s = c.getSize();
  const bgra = c.toBitmap();
  const data = new Uint8ClampedArray(s.width * s.height * 4);
  for (let i = 0; i < data.length; i += 4) {
    const a = bgra[i + 3];
    if (a === 0) continue;
    // Chromium 비트맵은 BGRA + 알파 곱해진 값 → RGBA 원래 값으로
    const m = a === 255 ? 1 : 255 / a;
    data[i] = Math.min(255, Math.round(bgra[i + 2] * m));
    data[i + 1] = Math.min(255, Math.round(bgra[i + 1] * m));
    data[i + 2] = Math.min(255, Math.round(bgra[i] * m));
    data[i + 3] = a;
  }
  return { left: x, top: y, imageData: { width: s.width, height: s.height, data } };
}
const empty = px => { if (!px) return true; const d = px.imageData.data; for (let i = 3; i < d.length; i += 16) if (d[i] > 8) return false; return true; };

/* send: CDP sendCommand, run: executeJavaScript, shot: (clip, png) */
async function sectionPsd({ run, send, sec, idx, scale, name }) {
  const W = sec.width || 860;
  const clip = { x: 0, y: sec.top, width: W, height: sec.height, scale: 1 };
  const cap = async () => nativeImage.createFromBuffer(Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, fromSurface: true, clip })).data, "base64"));
  const cls = async (add) => run(`(()=>{const h=document.documentElement;h.classList.remove('__nt','__np','__to');${add.map(c => `h.classList.add('${c}');`).join("")}return 1})()`);

  await run(`(()=>{if(!document.getElementById('__psdcss')){const s=document.createElement('style');s.id='__psdcss';s.textContent=${JSON.stringify(CSS)};document.head.appendChild(s)}document.querySelectorAll('[data-tx],[data-ph]').forEach(e=>{e.removeAttribute('data-tx');e.removeAttribute('data-ph')});return 1})()`);
  const info = JSON.parse(await run(`(${COLLECT})(${sec.top}, ${idx})`));

  await cls([]); const A = await cap();
  await cls(["__nt"]); const B = await cap();
  await cls(["__nt", "__np"]); const C = await cap();
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  await cls(["__to"]); const D = await cap();
  await send("Emulation.setDefaultBackgroundColorOverride", {});
  await cls([]);

  const S = A.getSize().width / W; // 실제 배율
  const full = { x: 0, y: 0, w: A.getSize().width, h: A.getSize().height };
  const sc = r => ({ x: r.x * S, y: r.y * S, w: r.w * S, h: r.h * S });

  const bg = pixels(C, full);
  const photoLayers = info.photos.map((p, i) => {
    const px = pixels(B, sc(p));
    return px && { name: `사진 ${i + 1}`, ...px };
  }).filter(Boolean);

  const textLayers = [];
  for (const t of info.texts) {
    const pad = 6;
    const px = pixels(D, sc({ x: t.box.x - pad, y: t.box.y - pad, w: t.box.w + pad * 2, h: t.box.h + pad * 2 }));
    if (empty(px)) continue;
    const r0 = t.runs[0];
    const style = r => ({
      font: { name: psName(r.family, r.weight, r.italic) },
      fontSize: +(r.size * S).toFixed(2),
      fillColor: { r: Math.round(r.color.r), g: Math.round(r.color.g), b: Math.round(r.color.b) },
      tracking: Math.round(r.track),
      autoLeading: false, leading: +(r.lh * S).toFixed(2),
    });
    const label = t.text.replace(/\r/g, " ").slice(0, 28);
    textLayers.push({
      name: label, opacity: r0.color.a < 1 ? r0.color.a : 1, ...px,
      text: {
        text: t.text,
        transform: [1, 0, 0, 1, +(t.x * S).toFixed(2), +(t.baseline * S).toFixed(2)],
        antiAlias: "smooth",
        style: style(r0),
        styleRuns: t.runs.map(r => ({ length: r.len, style: style(r) })),
        paragraphStyle: { justification: t.align },
      },
    });
  }

  const compositeRaw = pixels(A, full).imageData;
  const psd = {
    width: full.w, height: full.h,
    imageData: compositeRaw,
    children: [
      { name: "배경 · 장식", ...bg },
      ...(photoLayers.length ? [{ name: "사진", opened: true, children: photoLayers }] : []),
      ...(textLayers.length ? [{ name: "텍스트", opened: true, children: textLayers.reverse() }] : []),
    ],
  };
  const buf = writePsd(psd, { noBackground: true, generateThumbnail: false, psb: full.h > 30000 });
  const fonts = new Set(info.texts.flatMap(t => t.runs.map(r => fam(r.family))));
  return { buffer: Buffer.from(buf), fonts: [...fonts], texts: textLayers.length, photos: photoLayers.length,
    children: psd.children, composite: compositeRaw, width: full.w, height: full.h };
}

// 섹션 결과들을 세로로 이어 붙인 전체 한 장 (섹션마다 폴더 1개). 3만px 넘으면 PSB(대용량 문서)로 저장
function shiftLayer(l, dy) {
  const o = { ...l };
  if (o.top != null) o.top += dy;
  if (o.bottom != null) o.bottom += dy;
  if (o.text) o.text = { ...o.text, transform: o.text.transform.map((v, i) => i === 5 ? +(v + dy).toFixed(2) : v) };
  if (o.children) o.children = o.children.map(c => shiftLayer(c, dy));
  return o;
}
function fullPsd(parts) {
  const width = parts[0].width, height = parts.reduce((a, p) => a + p.height, 0);
  const data = new Uint8ClampedArray(width * height * 4);
  const groups = []; let y = 0;
  for (const p of parts) {
    const c = p.composite;
    if (c.width === width) data.set(c.data, y * width * 4);
    groups.push({ name: p.name, opened: false, children: p.children.map(l => shiftLayer(l, y)) });
    y += p.height;
  }
  const psb = height > 30000;
  const buf = writePsd({ width, height, imageData: { width, height, data }, children: groups.reverse() },
    { noBackground: true, generateThumbnail: false, psb });
  return { buffer: Buffer.from(buf), psb, height };
}

module.exports = { sectionPsd, fullPsd, psName };
