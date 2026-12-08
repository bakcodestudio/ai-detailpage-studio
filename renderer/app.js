/* AI 상세페이지 스튜디오 — 편집 화면 */
const D = window.DPE;
const S = window.studio;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const h = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ASSET_BASE = new URL("../", location.href).href;

let P = D.newProject();      // 현재 프로젝트
let filePath = null;         // 저장된 파일 경로
let sel = null;              // 선택된 섹션 id
let tab = "product";
let zoom = "fit";
let edited = false;          // 섹션 문구를 직접 고쳤는지
let missing = new Set();

/* ───────── 공통 ───────── */
function fileUrl(p) {
  const parts = p.replace(/\\/g, "/").split("/");
  return "file:///" + parts.map((s, i) => (i === 0 && /^[A-Za-z]:$/.test(s)) ? s : encodeURIComponent(s)).join("/");
}
function toast(msg, err) {
  const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "toast" + (err ? " err" : ""), err ? 5200 : 2600);
}
const cleanErr = e => String(e && e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, "");
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const changed = debounce(() => { renderPreview(); S.autosave({ project: P, path: filePath }); }, 220);
function touch() { changed(); }

// 사진 순서가 바뀌면 모든 섹션의 사진 번호를 다시 매김
function remapImages(fn) {
  const m = v => (v == null ? v : fn(v));
  for (const s of P.sections) {
    const d = s.data || {};
    if ("image" in d) d.image = m(d.image);
    if (Array.isArray(d.images)) d.images = d.images.map(m).filter(v => v != null);
    if (Array.isArray(d.items)) d.items.forEach(it => { if (it && "image" in it) it.image = m(it.image); });
  }
}

/* ───────── 미리보기 ───────── */
const frame = $("#preview");
let headSig = "";
function pageHtml(preview) {
  return D.buildPage(P, { assetBase: ASSET_BASE, imageUrl: fileUrl, preview });
}
function renderPreview() {
  const html = pageHtml(true);
  const i = html.indexOf("<body>"), j = html.lastIndexOf("</body>");
  const head = html.slice(0, i), body = html.slice(i + 6, j);
  const doc = frame.contentDocument;
  if (head === headSig && doc && doc.body) {
    doc.body.innerHTML = body;           // 같은 디자인이면 본문만 교체 (깜빡임·스크롤 유지)
    afterPreview();
  } else {
    const y = doc && doc.scrollingElement ? doc.scrollingElement.scrollTop : 0;
    headSig = head;
    frame.onload = () => {
      const d = frame.contentDocument;
      d.scrollingElement.scrollTop = y;
      d.addEventListener("click", e => { const s = e.target.closest("[data-sid]"); if (s) selectSection(s.dataset.sid, false); });
      afterPreview();
      d.fonts && d.fonts.ready.then(fitFrame);
    };
    frame.srcdoc = html;
  }
  $("#photoCount").textContent = P.images.length;
}
function afterPreview() {
  const d = frame.contentDocument;
  $$("[data-sid]", d).forEach(el => el.classList.toggle("sel", el.dataset.sid === sel));
  fitFrame();
}
function fitFrame() {
  const center = $("#stage");
  const avail = center.clientWidth - 64;
  const z = zoom === "fit" ? Math.min(1, avail / 860) : zoom;
  const H = center.clientHeight - 28;
  frame.style.width = "860px";
  frame.style.height = Math.round(H / z) + "px";
  frame.style.transform = `scale(${z})`;
  const wrap = $("#frameWrap");
  wrap.style.width = Math.round(860 * z) + "px";
  wrap.style.height = H + "px";
  $("#zoomVal").textContent = Math.round(z * 100) + "%";
}
window.addEventListener("resize", fitFrame);
$$("[data-zoom]").forEach(b => b.onclick = () => {
  const cur = zoom === "fit" ? parseFloat($("#zoomVal").textContent) / 100 : zoom;
  const v = b.dataset.zoom;
  zoom = v === "fit" ? "fit" : Math.max(.25, Math.min(1.5, Math.round((cur + (v === "+" ? .1 : -.1)) * 100) / 100));
  fitFrame();
});
function scrollPreviewTo(id) {
  const d = frame.contentDocument; if (!d) return;
  const el = d.querySelector(`[data-sid="${id}"]`);
  if (el) d.scrollingElement.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
}

/* ───────── 왼쪽: 상품 정보 ───────── */
function fld(key, label, opts = {}) {
  const v = h(P.product[key] || "");
  const lab = `<label>${label}${opts.req ? ' <span class="req">*</span>' : ""}${opts.small ? ` <small>${opts.small}</small>` : ""}</label>`;
  const ctrl = opts.ta
    ? `<textarea class="ta" data-p="${key}" rows="${opts.rows || 3}" placeholder="${h(opts.ph || "")}">${v}</textarea>`
    : `<input class="inp" data-p="${key}" value="${v}" placeholder="${h(opts.ph || "")}">`;
  return `<div class="fld">${lab}${ctrl}${opts.help ? `<p class="help">${opts.help}</p>` : ""}</div>`;
}
function renderProduct() {
  const cats = D.CATEGORIES.map(c => `<button class="chip ${P.category === c.id ? "on" : ""}" data-cat="${c.id}">${c.name}</button>`).join("");
  const tones = D.TONES.map(t => `<button class="chip ${P.product.tone === t ? "on" : ""}" data-tone="${h(t)}">${t}</button>`).join("");
  $("#leftBody").innerHTML = `
    <div class="grp"><h4>카테고리</h4><div class="chips">${cats}</div>
      <p class="help">카테고리에 맞춰 섹션 구성·디자인·필수 안내 문구가 추천돼요.</p></div>
    <div class="grp"><h4>기본 정보</h4>
      ${fld("name", "상품명", { req: 1, ph: "예) 프리미엄 디아섹 아크릴 액자" })}
      ${fld("brand", "브랜드명", { ph: "예) ARTTRE" })}
      ${fld("tagline", "한 줄 소개", { ph: "예) 사진이 작품이 되는 순간" })}
      ${fld("price", "가격", { ph: "예) 89,000원부터" })}
    </div>
    <div class="grp"><h4>상품의 강점</h4>
      ${fld("features", "핵심 특징", { ta: 1, rows: 5, small: "줄마다 하나", ph: "고투명 아크릴 - 사진 색감을 그대로 살려요\n무광 마감 - 빛 반사가 적어요\n벽걸이 부속 기본 포함", help: "'제목 - 설명' 형식으로 쓰면 AI 없이도 포인트·특징 섹션이 자동으로 채워져요." })}
      ${fld("target", "주요 고객", { ph: "예) 신혼부부, 웨딩 사진을 간직하고 싶은 분" })}
      <div class="fld"><label>문구 톤</label><div class="chips">${tones}</div></div>
    </div>
    <div class="grp"><h4>상세 정보 <span class="opt">선택</span></h4>
      ${fld("specs", "상품 정보 · 스펙", { ta: 1, rows: 4, small: "'항목: 내용'", ph: "소재: 아크릴 5T + 알루미늄 복합판\n사이즈: 20x30cm ~ 60x90cm\n제조국: 대한민국" })}
      ${fld("options", "옵션 · 사이즈", { ta: 1, rows: 3, small: "'옵션명 - 설명'", ph: "20x30 - 책상 위에 두기 좋은 크기\n40x60 - 거실 벽 포인트" })}
      ${fld("notice", "배송 · 교환 안내", { ta: 1, rows: 3, small: "비우면 카테고리 기본 문구", ph: "주문 제작 상품으로 결제 후 3~5일 내 출고됩니다." })}
      ${fld("extra", "AI에게 추가 요청", { ta: 1, rows: 2, ph: "예) 결혼 1주년 선물로 어필해 주세요" })}
    </div>`;
  $$("[data-p]").forEach(el => el.oninput = () => {
    P.product[el.dataset.p] = el.value;
    if (el.dataset.p === "name") syncName();
    touch();
  });
  $$("[data-cat]").forEach(b => b.onclick = () => setCategory(b.dataset.cat));
  $$("[data-tone]").forEach(b => b.onclick = () => { P.product.tone = b.dataset.tone; renderProduct(); touch(); });
}
function syncName() { $("#projName").value = P.product.name || ""; document.title = (P.product.name ? P.product.name + " — " : "") + "AI 상세페이지 스튜디오"; }
$("#projName").oninput = e => { P.product.name = e.target.value; if (tab === "product") { const i = $('[data-p="name"]'); if (i) i.value = e.target.value; } touch(); };

function setCategory(id) {
  if (P.category === id) return;
  const cat = D.findCat(id);
  const rebuild = !edited || confirm(`섹션 구성을 '${cat.name}'에 맞게 새로 만들까요?\n\n직접 고친 섹션 문구는 기본 문구로 바뀝니다.\n(취소를 누르면 디자인 추천만 적용돼요)`);
  P.category = id;
  P.theme = cat.theme; P.fontPair = cat.font; P.accent = "";
  if (rebuild) { P.sections = D.buildSections(P.product, id); edited = false; sel = null; renderRight(); }
  renderLeft(); touch();
  toast(`'${cat.name}'에 어울리는 디자인으로 바꿨어요`);
}

/* ───────── 왼쪽: 사진 ───────── */
function renderPhotos() {
  $("#leftBody").innerHTML = `
    <div class="drop" id="drop"><b>사진을 끌어다 놓거나 클릭해서 추가</b><span>JPG · PNG · WEBP / 여러 장 한 번에 가능</span></div>
    <p class="help" style="margin-top:12px">1번 사진이 메인(첫 화면)에 들어가요. 사진을 클릭하면 잘릴 때 기준이 되는 <b>초점</b>을 정할 수 있어요.</p>
    <div class="thumbs">${P.images.map((im, i) => {
      const [x, y] = (im.pos || "50% 50%").split(" ");
      return `<div class="th ${missing.has(im.path) ? "missing" : ""}" data-i="${i}">
        <img src="${h(fileUrl(im.path))}" draggable="false"><span class="no ${i === 0 ? "main" : ""}">${i === 0 ? "메인" : i + 1}</span>
        <span class="focus" style="left:${x};top:${y}"></span>
        <div class="tools"><button data-act="left" title="앞으로"><i class="ic-left"></i></button><button data-act="right" title="뒤로"><i class="ic-right"></i></button><button data-act="del" title="삭제"><i class="ic-x"></i></button></div></div>`;
    }).join("")}</div>`;
  $("#drop").onclick = async () => addImages(await S.pickImages());
  $$(".th").forEach(th => {
    const i = +th.dataset.i;
    $("img", th).onclick = e => {
      const r = e.target.getBoundingClientRect();
      const x = Math.round((e.clientX - r.left) / r.width * 100), y = Math.round((e.clientY - r.top) / r.height * 100);
      P.images[i].pos = `${x}% ${y}%`; $(".focus", th).style.cssText = `left:${x}%;top:${y}%`; touch();
    };
    $$("[data-act]", th).forEach(b => b.onclick = () => {
      const a = b.dataset.act;
      if (a === "del") {
        P.images.splice(i, 1);
        remapImages(v => v === i ? null : v > i ? v - 1 : v);
      } else {
        const j = a === "left" ? i - 1 : i + 1;
        if (j < 0 || j >= P.images.length) return;
        [P.images[i], P.images[j]] = [P.images[j], P.images[i]];
        remapImages(v => v === i ? j : v === j ? i : v);
      }
      renderPhotos(); renderEditor(); touch();
    });
  });
}
function addImages(paths) {
  const ok = (paths || []).filter(p => /\.(jpe?g|png|webp|gif|bmp)$/i.test(p) && !P.images.some(im => im.path === p));
  if (!ok.length) return;
  P.images.push(...ok.map(path => ({ path, pos: "50% 50%" })));
  // 아직 비어 있는 갤러리에는 남는 사진을 자동으로 채움
  const used = new Set();
  P.sections.forEach(s => { const d = s.data; if (d.image != null) used.add(d.image); });
  P.sections.filter(s => s.type === "gallery" && !(s.data.images || []).length).forEach(s => {
    s.data.images = P.images.map((_, i) => i).filter(i => !used.has(i)).slice(0, 6);
  });
  tab = "photos"; renderLeft(); renderEditor(); touch();
  toast(`사진 ${ok.length}장을 추가했어요`);
}
// 창 어디에 끌어다 놓아도 추가
document.addEventListener("dragover", e => { e.preventDefault(); const d = $("#drop"); d && d.classList.add("over"); });
document.addEventListener("dragleave", e => { if (!e.relatedTarget) { const d = $("#drop"); d && d.classList.remove("over"); } });
document.addEventListener("drop", e => {
  e.preventDefault();
  const paths = [...e.dataTransfer.files].map(f => S.pathForFile(f)).filter(Boolean);
  addImages(paths);
});

/* ───────── 왼쪽: 디자인 ───────── */
function loadAllFonts() {
  const seen = new Set();
  Object.values(D.FONT_FILES).flat().forEach(p => {
    if (seen.has(p)) return; seen.add(p);
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = ASSET_BASE + p; document.head.appendChild(l);
  });
}
function fontOptions(role, cur) {
  const groups = [["sans", "고딕"], ["serif", "명조 · 세리프"], ["display", "개성 · 제목용"], ["hand", "손글씨"]];
  const list = D.FONTS.filter(f => role === "en" ? true : f.ko);
  return `<option value="">조합 기본값</option>` + groups.map(([k, n]) => {
    const fs = list.filter(f => f.kind === k); if (!fs.length) return "";
    return `<optgroup label="${n}">${fs.map(f => `<option value="${h(f.f)}" ${cur === f.f ? "selected" : ""} style="font-family:'${f.f}'">${f.name}${f.ko ? "" : " (영문)"}</option>`).join("")}</optgroup>`;
  }).join("");
}
function renderDesign() {
  const cat = D.findCat(P.category);
  P.palette = P.palette || {}; P.fonts = P.fonts || {};
  if (P.accent) { P.palette.accent = P.accent; P.accent = ""; }   // 예전 프로젝트 호환
  const th = D.resolveTheme(P);
  const themes = D.THEMES.map(t => `<button class="card ${P.theme === t.id ? "on" : ""}" data-theme="${t.id}">
      <div class="swatch"><div class="a" style="background:${t.paper}"><i style="background:${t.ink};width:70%"></i><i style="background:${t.accent};width:40%"></i><i style="background:${t.mute};width:55%;opacity:.6"></i></div>
      <div class="b"><span style="background:${t.dark}"></span><span style="background:${t.accent}"></span></div></div>
      <b>${t.name}</b><small>${t.desc}${cat.theme === t.id ? " · 추천" : ""}</small></button>`).join("");
  const fonts = D.FONT_PAIRS.map(f => `<button class="card fcard ${P.fontPair === f.id ? "on" : ""}" data-font="${f.id}">
      <div class="smp" style="font-family:'${f.head}';font-weight:${f.headWeight};letter-spacing:${f.track}">가치를 담다</div>
      <div class="smpe" style="font-family:'${f.en}'">PREMIUM</div>
      <b>${f.name}</b><small>${f.desc}${cat.font === f.id ? " · 추천" : ""}</small></button>`).join("");
  const presets = ["#a8865a", "#b08d4f", "#c9a96e", "#c0646b", "#d98c8c", "#d9482b", "#e07a2f", "#6b7d4f", "#3f7d5c", "#00a396", "#2f6fed", "#1e3a8a", "#7b61ff", "#8e44ad", "#1b1a19"];
  const bgPresets = [["#ffffff", "#f6f3ee"], ["#fffdf8", "#f3efe6"], ["#fbf7f2", "#efe6da"], ["#ffffff", "#fbf2ef"], ["#ffffff", "#f4f6f8"], ["#f7f7f5", "#ebebe6"], ["#141414", "#1f1f1f"], ["#0f2a20", "#163a2c"]];
  const palette = D.PALETTE_KEYS.map(([k, name]) => `<label class="pc"><input type="color" data-pal="${k}" value="${th[k]}"><span>${name}</span><em>${th[k]}</em>${P.palette[k] ? `<button class="pr" data-palreset="${k}" title="테마 기본으로">↺</button>` : ""}</label>`).join("");
  $("#leftBody").innerHTML = `
    <div class="grp"><h4>테마</h4><div class="cards">${themes}</div></div>
    <div class="grp"><h4>포인트 컬러</h4><div class="colors">
      ${presets.map(c => `<button style="background:${c}" data-color="${c}" class="${th.accent.toLowerCase() === c ? "on" : ""}" title="${c}"></button>`).join("")}</div></div>
    <div class="grp"><h4>배경 조합 <span class="opt">기본 배경 + 보조 배경</span></h4><div class="colors">
      ${bgPresets.map(([a, b]) => `<button class="bgp" data-bg="${a},${b}" style="background:linear-gradient(135deg,${a} 50%,${b} 50%)" title="${a} / ${b}"></button>`).join("")}</div>
      <p class="help">어두운 배경을 고르면 글자색도 함께 밝게 바뀌어요.</p></div>
    <div class="grp"><h4>모든 색상 직접 고르기 ${Object.keys(P.palette).length ? `<button class="reset" id="palReset">전체 초기화</button>` : ""}</h4>
      <div class="pal">${palette}</div></div>
    <div class="grp"><h4>폰트 조합 <span class="opt">${D.FONT_PAIRS.length}종</span></h4><div class="cards">${fonts}</div></div>
    <div class="grp"><h4>폰트 직접 고르기 <span class="opt">총 ${D.FONTS.length}종</span></h4>
      <div class="fld"><label>제목 폰트</label><select class="inp" data-fnt="head">${fontOptions("head", P.fonts.head)}</select></div>
      <div class="fld"><label>본문 폰트</label><select class="inp" data-fnt="body">${fontOptions("body", P.fonts.body)}</select></div>
      <div class="fld"><label>영문 라벨 폰트</label><select class="inp" data-fnt="en">${fontOptions("en", P.fonts.en)}</select></div>
      <p class="help">모든 폰트는 상업적 이용이 가능한 무료 폰트(SIL OFL)로 프로그램에 내장되어 있어요. 본문은 가독성을 위해 고딕 계열을 권장해요.</p></div>
    <div class="grp"><h4>글자 크기 (가독성)</h4>
      <div class="seg">${D.READABILITY.map(r => `<button data-scale="${r.scale}" class="${Math.abs((P.scale || 1) - r.scale) < .01 ? "on" : ""}">${r.name}</button>`).join("")}</div>
      <p class="help">스마트스토어 모바일에서는 상세페이지가 약 45% 크기로 보여요. 본문이 작아 보이지 않도록 <b>'크게'</b> 이상을 권장해요.</p></div>`;
  const keepScroll = fn => () => { const y = $("#leftBody").scrollTop; fn(); renderDesign(); $("#leftBody").scrollTop = y; touch(); };
  $$("[data-theme]").forEach(b => b.onclick = keepScroll(() => { P.theme = b.dataset.theme; P.palette = {}; }));
  $$("[data-font]").forEach(b => b.onclick = keepScroll(() => { P.fontPair = b.dataset.font; P.fonts = {}; }));
  $$("[data-color]").forEach(b => b.onclick = keepScroll(() => { P.palette.accent = b.dataset.color; }));
  $$("[data-bg]").forEach(b => b.onclick = keepScroll(() => {
    const [bg, paper] = b.dataset.bg.split(",");
    Object.assign(P.palette, { bg, paper, cream: mix(paper, isDark(bg) ? "#ffffff" : "#000000", .05) });
    if (isDark(bg)) Object.assign(P.palette, { ink: "#f4f1ec", sub: "#c9c3ba", mute: "#8f8980", line: mix(bg, "#ffffff", .16), dark: mix(bg, "#000000", .35) });
    else ["ink", "sub", "mute", "line", "dark"].forEach(k => delete P.palette[k]);
  }));
  $$("[data-pal]").forEach(inp => {
    inp.oninput = () => { P.palette[inp.dataset.pal] = inp.value; inp.parentNode.querySelector("em").textContent = inp.value; touch(); };
    inp.onchange = keepScroll(() => {});
  });
  $$("[data-palreset]").forEach(b => b.onclick = e => { e.preventDefault(); keepScroll(() => delete P.palette[b.dataset.palreset])(); });
  const pr = $("#palReset"); if (pr) pr.onclick = keepScroll(() => { P.palette = {}; });
  $$("[data-fnt]").forEach(s => s.onchange = keepScroll(() => { if (s.value) P.fonts[s.dataset.fnt] = s.value; else delete P.fonts[s.dataset.fnt]; }));
  $$("[data-scale]").forEach(b => b.onclick = keepScroll(() => { P.scale = +b.dataset.scale; }));
}
const hex2rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
const isDark = x => { const [r, g, b] = hex2rgb(x); return (r * 299 + g * 587 + b * 114) / 1000 < 110; };
const mix = (a, b, t) => "#" + hex2rgb(a).map((v, i) => Math.round(v + (hex2rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");

function renderLeft() {
  $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  ({ product: renderProduct, photos: renderPhotos, design: renderDesign, templates: renderTemplates })[tab]();
  $("#leftBody").scrollTop = 0;
}
$$("#tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; renderLeft(); });

/* ───────── 왼쪽: 템플릿 ───────── */
const cloneSecs = secs => secs.map(s => ({ id: D.uid(), type: s.type, enabled: s.enabled !== false, data: JSON.parse(JSON.stringify(s.data || {})) }));
function tplCard(t) {
  const th = D.resolveTheme({ theme: t.theme, palette: t.palette });
  const fp = D.resolvePair({ fontPair: t.fontPair, fonts: t.fonts });
  const slots = new Set(); t.sections.forEach(s => { const d = s.data || {}; [d.image, ...(d.images || []), ...(Array.isArray(d.items) ? d.items.map(i => i && i.image) : [])].forEach(v => Number.isInteger(v) && slots.add(v)); });
  return `<div class="tpl" data-tid="${h(t.id)}">
    <div class="tpv" style="background:${th.bg}">
      <div class="tpa" style="background:${th.dark};color:${th.onDark}"><span style="font-family:'${fp.en}';color:${th.accent}">PREMIUM</span><b style="font-family:'${fp.head}';font-weight:${fp.headWeight}">가치를 담다</b></div>
      <div class="tpb" style="background:${th.paper}"><i style="background:${th.ink}"></i><i style="background:${th.accent};width:30%"></i><i style="background:${th.mute};width:60%"></i></div>
    </div>
    <div class="tpi"><b>${h(t.name)}</b><small>${h(t.desc || "")}</small>
      <small class="meta">섹션 ${t.sections.length}개 · 사진 ${slots.size}장 권장 · ${h(fp.name)}</small>
      <div class="tpo"><button class="btn hi" data-tapply="${h(t.id)}">적용</button>
      ${t.builtin ? "" : `<button class="btn" data-texp="${h(t.id)}">파일로 저장</button><button class="btn" data-tdel="${h(t.id)}">삭제</button>`}</div></div></div>`;
}
let userTpls = [];
async function renderTemplates() {
  userTpls = await S.listTemplates();
  $("#leftBody").innerHTML = `
    <button class="refbtn" id="btnRef"><i class="ic-spark"></i><span><b>레퍼런스로 템플릿 만들기</b><small>잘 만든 상세페이지 캡처나 주소를 넣으면 구성·색감·분위기를 분석해 새 템플릿을 만들어요</small></span></button>
    <div class="row2"><button class="btn" id="btnSaveTpl">현재 디자인 저장</button><button class="btn" id="btnImpTpl">템플릿 불러오기</button></div>
    <div class="grp"><h4>기본 템플릿 <span class="opt">${D.PRESETS.length}종</span></h4>${D.PRESETS.map(tplCard).join("")}</div>
    <div class="grp"><h4>내 템플릿 <span class="opt">${userTpls.length}개</span></h4>${userTpls.length ? userTpls.map(tplCard).join("") : `<p class="help">저장하거나 레퍼런스로 만든 템플릿이 여기에 모여요. '.dptemplate' 파일로 내보내 다른 PC에서 불러올 수도 있어요.</p>`}</div>`;
  const find = id => D.PRESETS.find(t => t.id === id) || userTpls.find(t => t.id === id);
  $$("[data-tapply]").forEach(b => b.onclick = () => applyTemplate(find(b.dataset.tapply)));
  $$("[data-texp]").forEach(b => b.onclick = async () => { const f = await S.exportTemplate(find(b.dataset.texp)); if (f) toast("템플릿 파일을 저장했어요"); });
  $$("[data-tdel]").forEach(b => b.onclick = async () => { if (confirm("이 템플릿을 삭제할까요?")) { await S.deleteTemplate(b.dataset.tdel); renderTemplates(); } });
  $("#btnRef").onclick = openReference;
  $("#btnSaveTpl").onclick = saveAsTemplate;
  $("#btnImpTpl").onclick = async () => { const n = await S.importTemplates(); if (n) { toast(`템플릿 ${n}개를 불러왔어요`); renderTemplates(); } };
}
function applyTemplate(t) {
  if (!t) return;
  if (edited && !confirm(`'${t.name}' 템플릿을 적용할까요?\n지금 섹션 구성과 문구가 템플릿으로 바뀝니다. (상품 정보와 사진은 그대로예요)`)) return;
  Object.assign(P, { theme: t.theme, palette: { ...(t.palette || {}) }, fontPair: t.fontPair, fonts: { ...(t.fonts || {}) }, scale: t.scale || P.scale, accent: "" });
  P.sections = cloneSecs(t.sections);
  sel = null; edited = false; headSig = "";
  renderRight(); renderPreview(); S.autosave({ project: P, path: filePath });
  toast(`'${t.name}' 적용 완료 — 사진을 넣고 'AI로 상세페이지 만들기'를 누르면 문구가 상품에 맞게 바뀌어요`);
}
function saveAsTemplate() {
  const box = modal(`<h3>템플릿으로 저장</h3><p class="lead">지금의 섹션 구성 · 문구 · 색상 · 폰트를 템플릿으로 저장해요. 사진은 저장되지 않고 '사진 자리'만 남아요.</p>
    <div class="fld"><label>템플릿 이름</label><input class="inp" id="tName" value="${h((P.product.name || "나의") + " 템플릿")}"></div>
    <div class="fld"><label>설명</label><input class="inp" id="tDesc" placeholder="예) 블랙 & 골드 프리미엄 · 웨딩 액자용"></div>
    <div class="mfoot"><button class="btn" id="tCancel">취소</button><button class="btn hi" id="tOk">저장</button></div>`);
  $("#tCancel").onclick = closeModal;
  $("#tOk").onclick = async () => {
    await S.saveTemplate({ name: $("#tName").value.trim() || "내 템플릿", desc: $("#tDesc").value.trim(), category: P.category, theme: P.theme, palette: P.palette || {}, fontPair: P.fontPair, fonts: P.fonts || {}, scale: P.scale,
      sections: P.sections.map(s => ({ type: s.type, enabled: s.enabled, data: s.data })) });
    closeModal(); toast("템플릿을 저장했어요"); tab = "templates"; renderLeft();
  };
  setTimeout(() => $("#tName").select(), 30);
}

/* 레퍼런스 → 템플릿 */
function openReference() {
  let files = [];
  const box = modal(`<h3>레퍼런스로 템플릿 만들기</h3>
    <p class="lead">참고할 상세페이지의 <b>구성 흐름 · 레이아웃 · 색감 · 글꼴 분위기</b>를 분석해 새 템플릿을 만들어요.
    원본의 사진 · 문장 · 로고는 가져오지 않고 새 견본 문구로 채우기 때문에 판매용 템플릿으로 써도 안전해요.</p>
    <div class="fld"><label>① 상세페이지 캡처 이미지 <small>긴 세로 캡처 그대로 넣어도 돼요</small></label>
      <div class="drop" id="refDrop"><b>캡처 이미지를 끌어다 놓거나 클릭</b><span>여러 장이면 위에서부터 순서대로 넣어 주세요</span></div><div id="refList" class="help"></div></div>
    <div class="fld"><label>② 또는 상세페이지 주소</label><input class="inp" id="refUrl" placeholder="https://..."><p class="help">로그인·보안 확인이 필요한 쇼핑몰은 주소로 열리지 않을 수 있어요. 그럴 땐 캡처를 넣어 주세요.</p></div>
    <div class="tip">분석에는 Anthropic API 키가 필요하고, 이미지 장수에 따라 1~3분 정도 걸려요.</div>
    <div class="mfoot"><button class="btn" id="rCancel">취소</button><button class="btn hi" id="rGo">분석 시작</button></div>`);
  const show = () => $("#refList").textContent = files.length ? `${files.length}장: ${files.map(f => f.split(/[\\/]/).pop()).join(", ")}` : "";
  const add = ps => { files.push(...ps.filter(p => /\.(jpe?g|png|webp)$/i.test(p) && !files.includes(p))); show(); };
  $("#refDrop").onclick = async () => add(await S.pickImages());
  $("#refDrop").addEventListener("drop", e => { e.preventDefault(); e.stopPropagation(); add([...e.dataTransfer.files].map(f => S.pathForFile(f))); }, true);
  $("#rCancel").onclick = closeModal;
  $("#rGo").onclick = async () => {
    const url = $("#refUrl").value.trim();
    if (!files.length && !url) return toast("캡처 이미지나 주소를 넣어 주세요", true);
    const st = await S.getSettings();
    if (!st.hasKey) return openSettings("레퍼런스 분석에는 Anthropic API 키가 필요해요.");
    closeModal();
    busy(true, "레퍼런스를 분석하고 있어요");
    const off = S.onAiProgress(m => { clearInterval(busy.t); $("#busyMsg").textContent = m; });
    try {
      const cat = D.findCat(P.category);
      const types = Object.fromEntries(Object.entries(D.SECTION_TYPES).map(([k, v]) => [k, `${v.name} (${v.desc})`]));
      const r = await S.analyzeReference({ files: url ? null : files, url: url || null, category: cat, product: P.product.name ? P.product : null, types, fonts: D.FONT_PAIRS.map(f => ({ id: f.id, name: f.name, desc: f.desc })) });
      const tpl = templateFromAnalysis(r, cat);
      const saved = await S.saveTemplate(tpl);
      busy(false);
      const b = modal(`<h3>새 템플릿 '${h(saved.name)}'</h3><p class="lead">${h(saved.desc || "")}</p>
        <div class="tip" style="white-space:pre-line">${h(r.analysis || "")}</div>
        <p class="help">섹션 ${saved.sections.length}개로 구성했어요. '내 템플릿'에 저장되었어요.</p>
        <div class="mfoot"><button class="btn" id="aLater">나중에</button><button class="btn hi" id="aApply">바로 적용</button></div>`);
      $("#aLater").onclick = () => { closeModal(); tab = "templates"; renderLeft(); };
      $("#aApply").onclick = () => { closeModal(); edited = false; applyTemplate(saved); tab = "templates"; renderLeft(); };
    } catch (e) {
      const m = cleanErr(e); busy(false);
      if (m === "NO_KEY") openSettings("API 키를 먼저 입력해 주세요."); else toast(m, true);
    } finally { off(); busy(false); }
  };
}
const VARIANT_KEY = { hero: ["layout", ["cover", "stack"]], feature: ["layout", ["wide", "inset"]], split: ["side", ["left", "right"]], chapter: ["tone", ["dark", "paper", "light"]], fullimage: ["height", ["tall", "wide"]] };
function templateFromAnalysis(r, cat) {
  const count = {};
  const sections = (r.sections || []).filter(g => D.SECTION_TYPES[g.type]).map(g => {
    const n = count[g.type] = (count[g.type] ?? -1) + 1;
    const base = D.defaultData(g.type, P.product.name ? P.product : {}, cat, n);
    const fix = v => (Number.isInteger(v) && v >= 0) ? v : -1;
    const data = D.fromGeneric(g.type, { ...g, photo: fix(g.photo), photos: (g.photos || []).filter(v => v >= 0) }, base);
    if (g.photo === -1 && "image" in data && g.type !== "hero") data.image = null;
    const vk = VARIANT_KEY[g.type]; if (vk && vk[1].includes(g.variant)) data[vk[0]] = g.variant;
    if (g.type === "chapter" && !data.no) data.no = String(n + 1).padStart(2, "0");
    return { type: g.type, enabled: true, data };
  });
  const palette = {};
  for (const [k, v] of Object.entries(r.palette || {})) if (/^#[0-9a-f]{6}$/i.test(v)) palette[k] = v.toLowerCase();
  return { name: r.name || "레퍼런스 템플릿", desc: r.desc || "", analysis: r.analysis || "", category: P.category, theme: "minimal", palette, fontPair: r.fontPair || "modern", fonts: {}, scale: 1.1, sections };
}

/* ───────── 오른쪽: 섹션 목록 ───────── */
function secTitle(s) {
  const name = (D.SECTION_TYPES[s.type] || {}).name || s.type;
  const t = (s.data.title || s.data.label || "").replace(/\*\*/g, "").split("\n")[0];
  return { name, t };
}
function renderRight() {
  let n = 0;
  $("#secList").innerHTML = P.sections.map((s, i) => {
    const { name, t } = secTitle(s);
    return `<li class="sec ${s.id === sel ? "on" : ""} ${s.enabled ? "" : "off"}" data-id="${s.id}">
      <span class="n">${s.enabled ? String(++n).padStart(2, "0") : "–"}</span><span class="t" title="${h(t)}">${name}</span>
      <span class="ops"><button data-op="up" title="위로"><i class="ic-up"></i></button><button data-op="down" title="아래로"><i class="ic-down"></i></button>
      <button data-op="vis" title="${s.enabled ? "숨기기" : "보이기"}"><i class="${s.enabled ? "ic-eye" : "ic-eyeoff"}"></i></button>
      <button data-op="dup" title="복제"><i class="ic-copy"></i></button><button data-op="del" title="삭제"><i class="ic-x"></i></button></span></li>`;
  }).join("");
  $$("#secList .sec").forEach(li => {
    const id = li.dataset.id;
    li.onclick = e => { if (!e.target.closest("[data-op]")) selectSection(id, true); };
    $$("[data-op]", li).forEach(b => b.onclick = () => secOp(id, b.dataset.op));
  });
  renderEditor();
}
function secOp(id, op) {
  const i = P.sections.findIndex(s => s.id === id); if (i < 0) return;
  const s = P.sections[i];
  if (op === "up" && i > 0) [P.sections[i - 1], P.sections[i]] = [P.sections[i], P.sections[i - 1]];
  if (op === "down" && i < P.sections.length - 1) [P.sections[i + 1], P.sections[i]] = [P.sections[i], P.sections[i + 1]];
  if (op === "vis") s.enabled = !s.enabled;
  if (op === "dup") { const c = JSON.parse(JSON.stringify(s)); c.id = D.uid(); P.sections.splice(i + 1, 0, c); sel = c.id; }
  if (op === "del") { if (!confirm(`'${secTitle(s).name}' 섹션을 삭제할까요?`)) return; P.sections.splice(i, 1); if (sel === id) sel = null; }
  edited = true; renderRight(); touch();
}
function selectSection(id, scroll) {
  sel = id; renderRight();
  const d = frame.contentDocument;
  if (d) $$("[data-sid]", d).forEach(el => el.classList.toggle("sel", el.dataset.sid === sel));
  if (scroll) scrollPreviewTo(id);
  const li = $(`#secList [data-id="${id}"]`); li && li.scrollIntoView({ block: "nearest" });
  $("#previewHint").style.opacity = 0;
}
$("#btnAddSec").onclick = e => {
  e.stopPropagation();
  const m = $("#addMenu");
  m.innerHTML = Object.entries(D.SECTION_TYPES).map(([k, t]) => `<button data-add="${k}"><b>${t.name}</b><small>${t.desc}</small></button>`).join("");
  m.hidden = !m.hidden;
  $$("[data-add]", m).forEach(b => b.onclick = () => {
    const type = b.dataset.add, cat = D.findCat(P.category);
    const n = P.sections.filter(s => s.type === type).length;
    const s = { id: D.uid(), type, enabled: true, data: D.defaultData(type, P.product, cat, n) };
    const at = sel ? P.sections.findIndex(x => x.id === sel) + 1 : P.sections.length;
    P.sections.splice(at, 0, s); sel = s.id; m.hidden = true; edited = true;
    renderRight(); touch(); setTimeout(() => scrollPreviewTo(s.id), 300);
  });
};
document.addEventListener("click", e => { if (!e.target.closest(".addwrap")) $("#addMenu").hidden = true; });

/* ───────── 오른쪽: 섹션 편집 폼 ───────── */
function picker(val, multi) {
  const set = multi ? (val || []) : [val];
  const none = multi ? "" : `<button class="pk none ${val == null ? "on" : ""}" data-pick="none">없음</button>`;
  if (!P.images.length) return `<div class="tip">왼쪽 <b>사진</b> 탭에서 사진을 먼저 추가해 주세요.</div>`;
  return `<div class="picks">${none}${P.images.map((im, i) => {
    const k = set.indexOf(i);
    return `<button class="pk ${k >= 0 ? "on" : ""}" data-pick="${i}"><img src="${h(fileUrl(im.path))}"><span class="idx">${i + 1}</span>${multi && k >= 0 ? `<span class="ord">${k + 1}</span>` : ""}</button>`;
  }).join("")}</div>`;
}
function control(f, val, path) {
  const lab = `<label>${f.label}</label>`;
  switch (f.type) {
    case "textarea": return `<div class="fld">${lab}<textarea class="ta" data-f="${path}" rows="${f.rows || 3}">${h(val)}</textarea></div>`;
    case "lines": return `<div class="fld">${lab}<textarea class="ta" data-f="${path}" rows="5">${h(val)}</textarea></div>`;
    case "select": return `<div class="fld">${lab}<div class="seg">${f.options.map(([v, t]) => `<button data-sel="${path}" data-v="${v}" class="${(val || f.options[0][0]) === v ? "on" : ""}">${t}</button>`).join("")}</div></div>`;
    case "image": return `<div class="fld">${lab}<div data-img="${path}">${picker(val, false)}</div></div>`;
    case "images": return `<div class="fld">${lab} <p class="help" style="margin:-2px 0 8px">누른 순서대로 배치돼요. 첫 사진은 크게 보여요.</p><div data-imgs="${path}">${picker(val, true)}</div></div>`;
    case "list": return `<div class="fld">${lab}${(val || []).map((it, k) => `<div class="li"><div class="lih"><span>${k + 1}</span><div>
        <button data-li="${path}" data-k="${k}" data-op="up" title="위로"><i class="ic-up"></i></button><button data-li="${path}" data-k="${k}" data-op="down" title="아래로"><i class="ic-down"></i></button><button data-li="${path}" data-k="${k}" data-op="del" title="삭제"><i class="ic-x"></i></button></div></div>
        ${f.item.map(sf => control({ ...sf, type: sf.type || "text" }, it[sf.k], `${path}.${k}.${sf.k}`)).join("")}</div>`).join("")}
        <button class="addli" data-addli="${path}">+ 항목 추가</button></div>`;
    default: return `<div class="fld">${lab}<input class="inp" data-f="${path}" value="${h(val)}"></div>`;
  }
}
const getP = (o, p) => p.split(".").reduce((a, k) => a == null ? a : a[k], o);
const setP = (o, p, v) => { const ks = p.split("."); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; };

function renderEditor() {
  const ed = $("#editor");
  const s = P.sections.find(x => x.id === sel);
  if (!s) { ed.innerHTML = `<div class="empty">편집할 섹션을 선택하세요.<br>미리보기에서 바로 클릭해도 돼요.</div>`; return; }
  const T = D.SECTION_TYPES[s.type];
  ed.innerHTML = `<div class="edhead"><b>${T.name}</b><small>${T.desc}</small></div>
    <div class="tip"><b>**강조할 단어**</b>처럼 별표 두 개로 감싸면 포인트 컬러로 강조돼요. 줄바꿈은 그대로 반영돼요.</div>
    ${T.fields.map(f => control(f, s.data[f.k], f.k)).join("")}`;
  const d = s.data;
  const upd = () => { edited = true; touch(); const li = $(`#secList [data-id="${s.id}"] .t`); };
  $$("[data-f]", ed).forEach(el => el.oninput = () => { setP(d, el.dataset.f, el.value); upd(); });
  $$("[data-sel]", ed).forEach(b => b.onclick = () => { setP(d, b.dataset.sel, b.dataset.v); upd(); renderEditor(); });
  $$("[data-img]", ed).forEach(box => $$("[data-pick]", box).forEach(b => b.onclick = () => {
    setP(d, box.dataset.img, b.dataset.pick === "none" ? null : +b.dataset.pick); upd(); renderEditor();
  }));
  $$("[data-imgs]", ed).forEach(box => $$("[data-pick]", box).forEach(b => b.onclick = () => {
    const arr = [...(getP(d, box.dataset.imgs) || [])], i = +b.dataset.pick, k = arr.indexOf(i);
    k >= 0 ? arr.splice(k, 1) : arr.push(i);
    setP(d, box.dataset.imgs, arr); upd(); renderEditor();
  }));
  $$("[data-li]", ed).forEach(b => b.onclick = () => {
    const arr = getP(d, b.dataset.li), k = +b.dataset.k, op = b.dataset.op;
    if (op === "del") arr.splice(k, 1);
    if (op === "up" && k > 0) [arr[k - 1], arr[k]] = [arr[k], arr[k - 1]];
    if (op === "down" && k < arr.length - 1) [arr[k + 1], arr[k]] = [arr[k], arr[k + 1]];
    upd(); renderEditor();
  });
  $$("[data-addli]", ed).forEach(b => b.onclick = () => {
    const path = b.dataset.addli; const f = T.fields.find(x => x.k === path);
    const arr = getP(d, path) || []; const it = {}; f.item.forEach(sf => it[sf.k] = sf.type === "image" ? null : "");
    arr.push(it); setP(d, path, arr); upd(); renderEditor();
  });
}

/* ───────── AI 생성 ───────── */
const BUSY_MSGS = ["상품 정보를 읽는 중…", "사진을 살펴보는 중…", "고객이 끌릴 포인트를 찾는 중…", "메인 카피를 다듬는 중…", "섹션별 문구를 쓰는 중…", "사진과 문구를 짝짓는 중…", "마지막으로 검토하는 중…"];
function busy(on, title) {
  $("#busy").hidden = !on;
  clearInterval(busy.t);
  if (on) {
    $("#busyTitle").textContent = title || "AI가 상세페이지를 만들고 있어요";
    let k = 0; $("#busyMsg").textContent = BUSY_MSGS[0];
    busy.t = setInterval(() => { k = Math.min(k + 1, BUSY_MSGS.length - 1); $("#busyMsg").textContent = BUSY_MSGS[k]; }, 6500);
  }
}
$("#btnAI").onclick = async () => {
  if (!P.product.name.trim()) { tab = "product"; renderLeft(); $('[data-p="name"]').focus(); return toast("상품명을 먼저 입력해 주세요", true); }
  const st = await S.getSettings();
  if (!st.hasKey) return openSettings("AI 문구 생성에는 Anthropic API 키가 필요해요. 키를 입력하면 바로 시작할 수 있어요.");
  if (edited && !confirm("AI가 모든 섹션 문구를 새로 작성합니다.\n직접 고친 문구는 바뀌어요. 계속할까요?")) return;
  const cat = D.findCat(P.category);
  const active = P.sections.filter(s => s.enabled);
  busy(true);
  try {
    const r = await S.generate({ project: P, category: cat, sections: active.map(s => ({ type: s.type, name: D.SECTION_TYPES[s.type].name })) });
    applyAI(active, r.sections);
    toast("상세페이지 문구를 완성했어요. 섹션을 눌러 자유롭게 다듬어 보세요");
  } catch (e) {
    const m = cleanErr(e);
    if (m === "NO_KEY") openSettings("API 키를 먼저 입력해 주세요.");
    else toast(m, true);
  } finally { busy(false); }
};
const EMPTY_OFF = new Set(["options", "compare", "keyfacts", "package"]);
function applyAI(active, results) {
  const n = P.images.length;
  active.forEach((s, i) => {
    const g = results[i]; if (!g) return;
    const fixP = v => (Number.isInteger(v) && v >= 0 && v < n) ? v : -1;
    g.photo = fixP(g.photo); g.photos = (g.photos || []).map(fixP).filter(v => v >= 0);
    const hadImg = "image" in s.data;
    s.data = D.fromGeneric(s.type, g, s.data);
    if (hadImg && s.data.image != null && s.data.image >= n) s.data.image = null;
    const list = s.data.items ?? s.data.rows;
    if (EMPTY_OFF.has(s.type) && Array.isArray(list) && !list.length) s.enabled = false;
  });
  edited = false;
  renderRight(); renderPreview(); S.autosave({ project: P, path: filePath });
}
$("#btnTemplate").onclick = () => {
  if (edited && !confirm("모든 섹션을 기본 문구로 다시 채울까요?\n직접 고친 문구는 바뀌어요.")) return;
  const imgs = P.images.length;
  P.sections = D.buildSections(P.product, P.category);
  P.sections.forEach(s => { const d = s.data; if ("image" in d && d.image != null && d.image >= imgs) d.image = imgs ? d.image % imgs : null; if (s.type === "gallery") d.images = P.images.map((_, i) => i).slice(1, 7); });
  sel = null; edited = false; renderRight(); touch();
  toast("입력한 상품 정보로 기본 문구를 채웠어요");
};

/* ───────── 저장 · 열기 ───────── */
function stamp() { return { ...P, product: { ...P.product } }; }
async function save(saveAs) {
  try {
    const f = await S.saveProject({ project: stamp(), filePath, saveAs });
    if (f) { filePath = f; toast("저장했어요"); S.autosave({ project: P, path: filePath }); }
  } catch (e) { toast(cleanErr(e), true); }
}
function loadInto(res) {
  if (!res || !res.project) return;
  P = Object.assign(D.newProject(), res.project);
  P.product = Object.assign(D.newProject().product, res.project.product || {});
  filePath = res.path || null; sel = null; edited = true; headSig = "";
  missing = new Set((res.missing || []).length ? P.images.filter(im => res.missing.includes(im.path.split(/[\\/]/).pop())).map(im => im.path) : []);
  syncName(); renderLeft(); renderRight(); renderPreview();
  if (res.missing && res.missing.length) toast(`찾을 수 없는 사진 ${res.missing.length}장이 있어요. 사진 탭에서 다시 넣어 주세요`, true);
}
$("#btnSave").onclick = () => save(false);
$("#btnOpen").onclick = async () => { try { const r = await S.openProject(); if (r) { loadInto(r); toast("프로젝트를 열었어요"); } } catch (e) { toast(cleanErr(e), true); } };
$("#btnNew").onclick = () => {
  if (!confirm("새 상세페이지를 만들까요?\n저장하지 않은 내용은 사라집니다.")) return;
  P = D.newProject(); filePath = null; sel = null; edited = false; missing = new Set(); headSig = ""; tab = "product";
  syncName(); renderLeft(); renderRight(); touch();
};
S.onOpenFile(loadInto);
document.addEventListener("keydown", e => {
  if (!e.ctrlKey) return;
  const k = e.key.toLowerCase();
  if (k === "s") { e.preventDefault(); save(e.shiftKey); }
  if (k === "o") { e.preventDefault(); $("#btnOpen").click(); }
  if (k === "e") { e.preventDefault(); openExport(); }
});

/* ───────── 모달 ───────── */
function modal(html) { $("#mbox").innerHTML = html; $("#modal").hidden = false; return $("#mbox"); }
function closeModal() { $("#modal").hidden = true; }
$("#modal").addEventListener("mousedown", e => { if (e.target.id === "modal" && !$("#modal").dataset.lock) closeModal(); });

/* 이미지 내보내기 */
async function openExport() {
  const st = await S.getSettings();
  let scale = st.scale || 2;
  const box = modal(`<h3>이미지로 내보내기</h3>
    <p class="lead">스마트스토어·쿠팡에 바로 올릴 수 있게 <b>섹션별 JPG</b>와 <b>전체 한 장</b>을 함께 저장해요. 섹션 중간이 잘리지 않아요.</p>
    <div class="fld"><label>해상도</label><div class="opts">
      <button class="optc" data-sc="1"><b>860px</b><small>표준 · 용량이 가벼워요</small></button>
      <button class="optc" data-sc="2"><b>1720px (권장)</b><small>2배 고화질 · 확대해도 선명해요</small></button></div></div>
    <div class="fld"><label>저장 위치</label><div class="path"><span id="outDir">${h(st.outDir)}</span><button class="btn" id="chDir">변경</button></div></div>
    <div id="exState"></div>
    <div class="mfoot"><button class="btn" id="exCancel">닫기</button><button class="btn hi" id="exGo">내보내기</button></div>`);
  const mark = () => $$("[data-sc]", box).forEach(b => b.classList.toggle("on", +b.dataset.sc === scale));
  mark(); $$("[data-sc]", box).forEach(b => b.onclick = () => { scale = +b.dataset.sc; mark(); S.setSettings({ scale }); });
  $("#chDir").onclick = async () => { const d = await S.pickFolder(); if (d) { await S.setSettings({ outDir: d }); $("#outDir").textContent = d; } };
  $("#exCancel").onclick = closeModal;
  $("#exGo").onclick = async () => {
    $("#exGo").disabled = true; $("#modal").dataset.lock = 1;
    $("#exState").innerHTML = `<div class="prog"><i id="exBar"></i></div><p class="help" id="exMsg">준비 중…</p>`;
    const off = S.onExportProgress(({ p, msg }) => { $("#exBar").style.width = Math.round(p * 100) + "%"; $("#exMsg").textContent = msg; });
    try {
      const r = await S.exportImages({ html: pageHtml(false), name: P.product.name || "상세페이지", scale, text: D.manuscript(P) });
      $("#exState").innerHTML = `<p class="help ok" style="margin-top:14px;font-size:13px;line-height:1.7">✓ ${r.count}개 섹션 이미지 + 전체 이미지 ${r.fulls.length}장 + 포토샵 파일(전체 1장 + 섹션별 ${Math.max(0, (r.psds || []).length - 1)}개) + 텍스트 원고를 저장했어요.<br>
        <span style="color:var(--sub)">전체 길이 ${r.height.toLocaleString()}px (${scale === 2 ? "고화질 " + r.heightScaled.toLocaleString() + "px" : "860px 기준"})</span></p>`;
      $("#exGo").textContent = "폴더 열기"; $("#exGo").disabled = false;
      $("#exGo").onclick = () => { S.openPath(r.dir); closeModal(); };
    } catch (e) {
      $("#exState").innerHTML = `<p class="help bad" style="margin-top:14px">${h(cleanErr(e))}</p>`; $("#exGo").disabled = false;
    } finally { off(); delete $("#modal").dataset.lock; }
  };
}
$("#btnExport").onclick = openExport;

/* 설정 */
let updState = { state: "idle" };
async function openSettings(notice) {
  const st = await S.getSettings(); const info = await S.info();
  const box = modal(`<h3>설정</h3>
    ${notice ? `<p class="lead" style="color:#c9b8ff">${h(notice)}</p>` : `<p class="lead">AI 문구 생성과 업데이트를 관리해요.</p>`}
    <div class="fld"><label>Anthropic API 키 ${st.hasKey ? '<small class="ok">● 저장됨</small>' : '<small class="bad">● 없음</small>'}</label>
      <div class="keyrow"><input class="inp" id="apiKey" type="password" placeholder="${st.hasKey ? "새 키로 바꾸려면 입력" : "sk-ant-..."}" spellcheck="false"><button class="btn" id="keyShow">보기</button></div>
      <p class="help">Claude Console(console.anthropic.com)에 로그인 → API Keys에서 발급할 수 있어요. 키는 이 PC에 암호화되어 저장되고, 사용한 만큼 본인 계정에 요금이 청구돼요.
      <a href="#" id="keyLink" style="color:#a58bff">발급 페이지 열기</a>${st.hasKey ? ` · <a href="#" id="keyDel" style="color:#ff8b90">키 삭제</a>` : ""}</p></div>
    <div class="fld"><label>AI 작성 방식</label><div class="seg">
      ${[["low", "빠르게"], ["medium", "균형 (권장)"], ["high", "꼼꼼하게"]].map(([v, t]) => `<button data-eff="${v}" class="${st.effort === v ? "on" : ""}">${t}</button>`).join("")}</div>
      <p class="help">'꼼꼼하게'는 시간이 더 걸리고 비용이 조금 더 들어요. 모델이 혼잡하면 자동으로 대체 모델이 사용돼요.</p></div>
    <div class="fld"><label>프로그램 버전</label>
      <div class="path"><span>v${h(info.version)} <span id="updTxt" style="margin-left:8px"></span></span><button class="btn" id="updBtn">업데이트 확인</button></div></div>
    <div class="mfoot"><button class="btn" id="stClose">닫기</button><button class="btn hi" id="stSave">저장</button></div>`);
  let effort = st.effort;
  $$("[data-eff]", box).forEach(b => b.onclick = () => { effort = b.dataset.eff; $$("[data-eff]", box).forEach(x => x.classList.toggle("on", x === b)); });
  $("#keyShow").onclick = () => { const i = $("#apiKey"); i.type = i.type === "password" ? "text" : "password"; };
  $("#keyLink").onclick = e => { e.preventDefault(); S.openExternal("https://console.anthropic.com/settings/keys"); };
  const del = $("#keyDel"); if (del) del.onclick = async e => { e.preventDefault(); if (confirm("저장된 API 키를 삭제할까요?")) { await S.setSettings({ apiKey: "" }); openSettings(); } };
  $("#updBtn").onclick = () => { S.checkUpdate(); };
  showUpdText();
  $("#stClose").onclick = closeModal;
  $("#stSave").onclick = async () => {
    const k = $("#apiKey").value.trim();
    if (k && !/^sk-ant-/.test(k) && !confirm("일반적인 Anthropic API 키 형식(sk-ant-…)이 아니에요. 그래도 저장할까요?")) return;
    await S.setSettings(k ? { apiKey: k, effort } : { effort });
    closeModal(); toast(k ? "API 키를 저장했어요" : "설정을 저장했어요");
  };
  setTimeout(() => !st.hasKey && $("#apiKey").focus(), 50);
}
$("#btnSettings").onclick = () => openSettings();

/* ───────── 자동 업데이트 ───────── */
function showUpdText() {
  const t = $("#updTxt"); if (!t) return;
  const u = updState;
  t.textContent = { checking: "확인 중…", none: "최신 버전이에요", available: `새 버전 v${u.version} 있음`, progress: `다운로드 ${u.percent || 0}%`, downloaded: `v${u.version} 설치 준비 완료`, error: u.message, dev: "개발 모드에서는 업데이트를 확인하지 않아요" }[u.state] || "";
  t.className = u.state === "error" ? "bad" : (u.state === "available" || u.state === "downloaded") ? "ok" : "";
}
S.onUpdate(u => {
  updState = u; showUpdText();
  const bar = $("#updBar");
  $("#updDot").hidden = !(u.state === "available" || u.state === "downloaded");
  if (u.state === "available") {
    bar.hidden = false;
    bar.innerHTML = `<b>새 버전 v${h(u.version)}</b><span>이 나왔어요.</span><span class="sp"></span><button class="btn" id="ubLater">나중에</button><button class="btn hi" id="ubGo">지금 업데이트</button>`;
    $("#ubLater").onclick = () => { bar.hidden = true; fitFrame(); };
    $("#ubGo").onclick = () => { S.downloadUpdate(); bar.innerHTML = `<b>업데이트 다운로드 중</b><span class="sp"></span><div class="pbar"><i style="width:0"></i></div><span id="ubPct">0%</span>`; };
  } else if (u.state === "progress" && !bar.hidden) {
    const i = $(".pbar i", bar); if (i) i.style.width = u.percent + "%"; const p = $("#ubPct"); if (p) p.textContent = u.percent + "%";
  } else if (u.state === "downloaded") {
    bar.hidden = false;
    bar.innerHTML = `<b>v${h(u.version)} 준비 완료</b><span>— 재시작하면 새 버전이 설치돼요. 작업은 자동 저장되어 있어요.</span><span class="sp"></span><button class="btn" id="ubLater">종료할 때 설치</button><button class="btn hi" id="ubGo">지금 재시작</button>`;
    $("#ubLater").onclick = () => { bar.hidden = true; fitFrame(); };
    $("#ubGo").onclick = async () => { await S.autosave({ project: P, path: filePath }); S.installUpdate(); };
  } else if (u.state === "none" && $("#modal").hidden === false) {
    // 설정 창에서 직접 확인한 경우에만 표시
  }
  fitFrame();
});

/* ───────── 시작 ───────── */
(async function init() {
  loadAllFonts();
  const res = await S.startup();
  if (res && res.project) {
    P = Object.assign(D.newProject(), res.project);
    P.product = Object.assign(D.newProject().product, res.project.product || {});
    filePath = res.path || null; edited = true;
    if (res.missing) missing = new Set(P.images.filter(im => res.missing.includes(im.path.split(/[\\/]/).pop())).map(im => im.path));
  }
  syncName(); renderLeft(); renderRight(); renderPreview();
  setTimeout(() => $("#previewHint").style.opacity = 0, 7000);
  const st = await S.getSettings();
  if (!st.hasKey && !res) setTimeout(() => toast("설정(⚙)에서 API 키를 넣으면 AI가 문구를 써 줘요"), 1200);
})();
