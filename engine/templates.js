/* 상세페이지 생성 엔진: 프로젝트 데이터 → 860px HTML
   미리보기(렌더러)와 이미지 내보내기에서 같은 코드를 사용 */
(function (root) {
  const D = (typeof module !== "undefined" && typeof require === "function")
    ? Object.assign({}, require("./themes"), require("./fonts"), require("./categories"))
    : root.DPE;

  const RADIUS = { noir: 0, minimal: 6, natural: 8, blush: 22, fresh: 22, tech: 14, royal: 0 };

  /* ───────── 섹션 정의 (편집 폼 자동 생성에 사용) ───────── */
  const F = {
    label:   { k: "label",    label: "영문 라벨", type: "text" },
    title:   { k: "title",    label: "제목", type: "textarea", rows: 2 },
    body:    { k: "body",     label: "본문", type: "textarea", rows: 4 },
    image:   { k: "image",    label: "사진", type: "image" },
  };
  const SECTION_TYPES = {
    hero:    { name: "메인", desc: "첫 화면 · 대표 사진과 메인 카피",
               fields: [{ k: "layout", label: "레이아웃", type: "select", options: [["cover", "사진 위에 글씨"], ["stack", "글씨 아래 사진"]] },
                        { k: "eyebrow", label: "영문 라벨", type: "text" },
                        { k: "title", label: "메인 문구", type: "textarea", rows: 2 },
                        { k: "subtitle", label: "서브 문구", type: "textarea", rows: 2 }, F.image] },
    intro:   { name: "브랜드 스토리", desc: "공감 · 문제 제기 · 브랜드 이야기", fields: [F.label, F.title, F.body, F.image] },
    points:  { name: "핵심 포인트", desc: "구매 이유 3~4가지",
               fields: [F.label, F.title, { k: "items", label: "포인트", type: "list", item: [{ k: "title", label: "제목" }, { k: "desc", label: "설명", type: "textarea" }] }] },
    feature: { name: "특징 상세", desc: "사진 + 상세 설명",
               fields: [{ k: "layout", label: "레이아웃", type: "select", options: [["wide", "사진 크게 (가운데 정렬)"], ["inset", "사진 여백 (왼쪽 정렬)"]] },
                        F.label, F.title, F.body, { k: "bullets", label: "체크 포인트 (줄마다 하나)", type: "lines" }, F.image] },
    gallery: { name: "갤러리", desc: "디테일 · 연출 사진 모음", fields: [F.label, F.title, { k: "images", label: "사진들", type: "images" }] },
    options: { name: "옵션·사이즈", desc: "색상 · 사이즈 · 구성",
               fields: [F.label, F.title, F.body, { k: "items", label: "옵션", type: "list", item: [{ k: "name", label: "옵션명" }, { k: "desc", label: "설명", type: "textarea" }, { k: "image", label: "사진", type: "image" }] }] },
    spec:    { name: "상품 정보", desc: "스펙 · 정보 고시",
               fields: [F.label, F.title, { k: "rows", label: "항목", type: "list", item: [{ k: "k", label: "항목명" }, { k: "v", label: "내용", type: "textarea" }] }, F.image] },
    compare: { name: "비교", desc: "일반 제품과 비교",
               fields: [F.label, F.title, { k: "colA", label: "우리 상품 열 이름", type: "text" }, { k: "colB", label: "비교 대상 열 이름", type: "text" },
                        { k: "rows", label: "비교 항목", type: "list", item: [{ k: "label", label: "항목" }, { k: "a", label: "우리 상품" }, { k: "b", label: "비교 대상" }] }] },
    steps:   { name: "사용 방법", desc: "단계별 안내",
               fields: [F.label, F.title, { k: "items", label: "단계", type: "list", item: [{ k: "title", label: "제목" }, { k: "desc", label: "설명", type: "textarea" }] }] },
    faq:     { name: "자주 묻는 질문", desc: "구매 전 궁금증 해소",
               fields: [F.label, F.title, { k: "items", label: "질문", type: "list", item: [{ k: "q", label: "질문" }, { k: "a", label: "답변", type: "textarea" }] }] },
    outro:   { name: "마무리", desc: "마지막 한 줄 · 구매 유도", fields: [{ k: "eyebrow", label: "영문 라벨", type: "text" }, F.title, F.body, F.image] },
    notice:  { name: "구매 안내", desc: "배송 · 교환 · 반품", fields: [F.title, { k: "items", label: "안내 문구 (줄마다 하나)", type: "lines" }] },
  };

  /* ───────── 유틸 ───────── */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // **강조** → 포인트 컬러, 줄바꿈 유지
  const T = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="hl">$1</b>').replace(/\n/g, "<br>");
  const lines = s => String(s || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const splitPair = (line, seps = [" - ", " : ", ": ", ":", " – ", "-"]) => {
    for (const sp of seps) { const i = line.indexOf(sp); if (i > 0) return [line.slice(0, i).trim(), line.slice(i + sp.length).trim()]; }
    return [line.trim(), ""];
  };
  const pad2 = n => String(n).padStart(2, "0");
  const uid = () => Math.random().toString(36).slice(2, 9);
  // 받침에 따라 조사 선택: josa("액자","과","와") → "액자와"
  const josa = (w, withB, noB) => { const c = String(w).trim().slice(-1).charCodeAt(0); const has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : /[0-9LMNR]$/i.test(w) && !/[0-9]$/.test(w) ? true : false; return w + (has ? withB : noB); };

  function findCat(id) { return D.CATEGORIES.find(c => c.id === id) || D.CATEGORIES[D.CATEGORIES.length - 1]; }

  /* ───────── 템플릿 문구 (AI를 쓰지 않을 때) ───────── */
  function defaultData(type, p, cat, n) {
    const name = p.name || "상품명을 입력하세요";
    const feats = lines(p.features).map(l => splitPair(l, [" - ", " : ", ": ", " – "]));
    switch (type) {
      case "hero": return { layout: "cover", eyebrow: p.brand || cat.en, title: name, subtitle: p.tagline || "한 줄 소개를 입력하면 이곳에 표시됩니다.", image: 0 };
      case "intro": return { label: "STORY", title: p.target ? `${josa(p.target, "을", "를")} 위한\n**${name}**` : `매일이 달라지는\n**작은 선택**`,
        body: p.tagline ? `${p.tagline}\n오래 고민하고, 꼼꼼하게 만들었습니다.` : "브랜드가 이 상품을 만든 이유와\n고객이 얻게 될 변화를 이야기해 주세요.", image: 1 };
      case "points": return { label: "WHY US", title: `${p.name ? josa(name, "을", "를") : "이 상품을"}\n선택해야 하는 이유`,
        items: (feats.length ? feats.slice(0, 4) : [["핵심 특징 1", "상품정보 탭의 '핵심 특징'에 입력한 내용이 들어갑니다."], ["핵심 특징 2", ""], ["핵심 특징 3", ""]]).map(([t, d]) => ({ title: t, desc: d })) };
      case "feature": { const f = feats[n] || ["특징을 소개해 주세요", ""]; return { layout: n % 2 ? "inset" : "wide", label: `POINT ${pad2(n + 1)}`, title: f[0], body: f[1] || "이 특징이 고객에게 어떤 도움이 되는지 구체적으로 적어 주세요.", bullets: "", image: 2 + n }; }
      case "gallery": return { label: "DETAIL", title: "디테일까지 완벽하게", images: [] };
      case "options": { const o = lines(p.options).map(l => splitPair(l)); return { label: "OPTION", title: "옵션 안내", body: "", items: (o.length ? o : [["옵션 A", "설명"], ["옵션 B", "설명"]]).map(([a, b]) => ({ name: a, desc: b, image: null })) }; }
      case "spec": { const r = lines(p.specs).map(l => splitPair(l, [": ", ":", " : ", " - "])); return { label: "INFORMATION", title: "상품 정보", rows: (r.length ? r : [["상품명", p.name || ""], ["구성", ""], ["소재/원료", ""], ["제조국", ""]]).map(([k, v]) => ({ k, v })), image: null }; }
      case "compare": return { label: "COMPARE", title: "무엇이 다른가요?", colA: p.name || "우리 상품", colB: "일반 제품", rows: [{ label: "항목 1", a: "", b: "" }, { label: "항목 2", a: "", b: "" }, { label: "항목 3", a: "", b: "" }] };
      case "steps": return { label: "HOW TO", title: cat.steps, items: [{ title: "1단계", desc: "" }, { title: "2단계", desc: "" }, { title: "3단계", desc: "" }] };
      case "faq": return { label: "FAQ", title: "자주 묻는 질문", items: [{ q: "배송은 얼마나 걸리나요?", a: "결제 확인 후 영업일 기준 1~3일 이내 출고됩니다." }, { q: "교환·반품은 어떻게 하나요?", a: "수령 후 7일 이내 고객센터 또는 톡톡 문의로 접수해 주세요." }] };
      case "outro": return { eyebrow: p.brand || cat.en, title: p.name ? `오늘, ${josa(name, "과", "와")} 함께` : "마지막 한 줄로 마음을 움직이세요", body: p.tagline || "", image: 0 };
      case "notice": return { title: "구매 전 꼭 확인해 주세요", items: (lines(p.notice).length ? lines(p.notice) : cat.notice).join("\n") };
    }
    return {};
  }

  function buildSections(p, catId) {
    const cat = findCat(catId);
    const count = {};
    return cat.sections.map(type => {
      const n = count[type] = (count[type] ?? -1) + 1;
      return { id: uid(), type, enabled: true, data: defaultData(type, p, cat, n) };
    });
  }

  function newProject() {
    const cat = findCat("fashion");
    const p = { name: "", brand: "", tagline: "", features: "", target: "", tone: "고급스럽게", price: "", specs: "", options: "", notice: "", extra: "" };
    return { version: 1, category: cat.id, theme: cat.theme, fontPair: cat.font, accent: "", scale: 1.1, product: p, images: [], sections: buildSections(p, cat.id) };
  }

  /* ───────── 디자인 CSS ───────── */
  function css(th, fp, accent, scale) {
    const ac = accent || th.accent;
    return `
:root{--bg:${th.bg};--paper:${th.paper};--cream:${th.cream};--ink:${th.ink};--sub:${th.sub};--mute:${th.mute};--line:${th.line};--ac:${ac};--dark:${th.dark};--od:${th.onDark};--ods:${th.onDarkSub};
--fh:'${fp.head}','Pretendard',serif;--fb:'${fp.body}','Pretendard',sans-serif;--fe:'${fp.en}','${fp.body}',sans-serif;--hw:${fp.headWeight};--tr:${fp.track};--s:${scale};--r:${RADIUS[th.id] ?? 0}px}
*{margin:0;padding:0;box-sizing:border-box}
html{background:var(--bg)}
body{width:860px;margin:0 auto;background:var(--bg);color:var(--ink);font-family:var(--fb);font-size:calc(23px*var(--s));line-height:1.75;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased;letter-spacing:-.012em}
img{display:block;width:100%;height:100%;object-fit:cover}
b,strong{font-weight:700}
.sec{position:relative;overflow:hidden;background:var(--bg)}
.pad{padding:150px 70px}
.paper{background:var(--paper)}
.dark{background:var(--dark);color:var(--od)}
.dark .lead,.dark .desc{color:var(--ods)}
.c{text-align:center}
.en{display:block;font-family:var(--fe);font-weight:500;font-size:calc(16px*var(--s));line-height:1.4;letter-spacing:.34em;text-transform:uppercase;color:var(--ac)}
.h1{font-family:var(--fh);font-weight:var(--hw);font-size:calc(64px*var(--s));line-height:1.26;letter-spacing:var(--tr);margin-top:28px}
.h2{font-family:var(--fh);font-weight:var(--hw);font-size:calc(46px*var(--s));line-height:1.36;letter-spacing:var(--tr);margin-top:24px}
.lead{margin-top:34px;color:var(--sub);font-size:calc(23px*var(--s));line-height:1.82}
.rule{display:block;width:40px;height:2px;background:var(--ac);margin:42px auto 0}
.hl{color:var(--ac)}
.dark .hl,.cover .hl{color:inherit;box-shadow:inset 0 -.38em 0 color-mix(in srgb,var(--ac) 55%,transparent)}
.pic{position:relative;overflow:hidden;background:var(--cream);border-radius:var(--r)}
.ph{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:var(--mute);font-family:var(--fe);font-size:15px;letter-spacing:.3em;background:repeating-linear-gradient(135deg,var(--paper) 0 18px,var(--cream) 18px 36px);border-radius:var(--r)}
.ph::before{content:"";width:46px;height:36px;border:2px solid var(--mute);border-radius:6px;opacity:.6}

/* HERO */
.cover{height:1180px;color:#fff;background:var(--dark)}
.cover>.pic{position:absolute;inset:0;border-radius:0}
.cover .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.28) 0%,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 46%,rgba(0,0,0,.66) 100%)}
.cover .txt{position:absolute;left:70px;right:70px;bottom:120px;text-align:center}
.cover .en{color:rgba(255,255,255,.88)}
.cover .sub{margin-top:30px;font-size:calc(24px*var(--s));line-height:1.7;color:rgba(255,255,255,.88)}
.cover .rule{background:#fff;opacity:.7}
.cover .ph{position:absolute;inset:0;border-radius:0}
.stack{background:var(--paper);padding:140px 0 100px}
.stack .txt{padding:0 70px;text-align:center}
.stack .sub{margin-top:30px;color:var(--sub);font-size:calc(24px*var(--s))}
.stack .pic{margin:90px 70px 0;aspect-ratio:4/5}

/* INTRO */
.intro .pic{margin-top:100px;aspect-ratio:3/2}

/* POINTS */
.plist{margin-top:90px;border-top:1.5px solid var(--ink);text-align:left}
.pitem{display:grid;grid-template-columns:120px 1fr;gap:10px;padding:46px 0;border-bottom:1px solid var(--line)}
.pnum{font-family:var(--fe);font-size:calc(50px*var(--s));line-height:1;color:var(--ac);font-weight:500;letter-spacing:-.02em;padding-top:4px}
.ptit{font-size:calc(29px*var(--s));font-weight:700;line-height:1.45;letter-spacing:-.03em}
.desc{margin-top:12px;color:var(--sub);font-size:calc(21px*var(--s));line-height:1.75}

/* FEATURE */
.fw>.pic{aspect-ratio:860/760;border-radius:0}
.fw .pad{padding-top:110px}
.fi .pic{margin:80px 0 0;aspect-ratio:1/1}
.checks{margin-top:46px;list-style:none;text-align:left;border-top:1px solid var(--line)}
.checks li{position:relative;padding:24px 0 24px 50px;border-bottom:1px solid var(--line);font-size:calc(22px*var(--s));line-height:1.6}
.checks li::before{content:"";position:absolute;left:8px;top:calc(24px + .8em*var(--s) - 9px);width:18px;height:9px;border-left:2.5px solid var(--ac);border-bottom:2.5px solid var(--ac);transform:rotate(-45deg)}
.fw .checks{max-width:620px;margin-left:auto;margin-right:auto}

/* GALLERY */
.gal{padding:150px 40px}
.ggrid{margin-top:90px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ggrid .pic{aspect-ratio:1/1}
.ggrid .pic.wide{grid-column:span 2;aspect-ratio:16/11}

/* OPTIONS */
.ogrid{margin-top:80px;display:grid;grid-template-columns:1fr 1fr;gap:22px;text-align:left}
.ocard{background:var(--paper);border-radius:var(--r);overflow:hidden}
.ocard .pic{aspect-ratio:1/1;border-radius:0}
.ocard .ob{padding:32px 32px 38px}
.oname{font-size:calc(26px*var(--s));font-weight:700;letter-spacing:-.03em;line-height:1.45}
.ocard .desc{font-size:calc(20px*var(--s))}
.ogrid.solo{grid-template-columns:1fr}

/* SPEC */
.spec .pic{margin-top:80px;aspect-ratio:3/2}
.tbl{width:100%;margin-top:80px;border-collapse:collapse;border-top:1.5px solid var(--ink);text-align:left}
.tbl th,.tbl td{padding:28px 0;border-bottom:1px solid var(--line);vertical-align:top;font-size:calc(21px*var(--s));line-height:1.65}
.tbl th{width:210px;color:var(--sub);font-weight:500;padding-right:24px}

/* COMPARE */
.cmp{width:100%;margin-top:80px;border-collapse:separate;border-spacing:0;text-align:center}
.cmp th,.cmp td{padding:28px 16px;border-bottom:1px solid var(--line);font-size:calc(21px*var(--s));line-height:1.55}
.cmp thead th{font-size:calc(20px*var(--s));color:var(--sub);font-weight:500;border-bottom:1.5px solid var(--ink)}
.cmp thead th.us{background:var(--ac);color:#fff;font-weight:700;border-radius:var(--r) var(--r) 0 0;border-bottom-color:var(--ac)}
.cmp td.us{background:color-mix(in srgb,var(--ac) 8%,var(--bg));font-weight:700;color:var(--ink)}
.cmp td.lb{color:var(--sub);text-align:left;font-weight:500;width:200px}
.cmp td.ot{color:var(--mute)}

/* STEPS */
.slist{margin-top:90px;text-align:left}
.sitem{position:relative;display:grid;grid-template-columns:100px 1fr;padding-bottom:54px}
.sitem:not(:last-child)::after{content:"";position:absolute;left:33px;top:72px;bottom:6px;width:1px;background:var(--line)}
.snum{width:68px;height:68px;border-radius:50%;border:1.5px solid var(--ac);display:flex;align-items:center;justify-content:center;font-family:var(--fe);font-size:calc(22px*var(--s));color:var(--ac);background:var(--bg);font-weight:500}
.paper .snum{background:var(--paper)}
.stit{font-size:calc(27px*var(--s));font-weight:700;letter-spacing:-.03em;line-height:1.45;padding-top:12px}

/* FAQ */
.flist{margin-top:80px;border-top:1.5px solid var(--ink);text-align:left}
.fitem{padding:40px 0;border-bottom:1px solid var(--line)}
.fq,.fa{display:grid;grid-template-columns:54px 1fr}
.fq{font-size:calc(24px*var(--s));font-weight:700;letter-spacing:-.03em;line-height:1.5}
.fa{margin-top:14px;color:var(--sub);font-size:calc(21px*var(--s));line-height:1.75}
.fq i,.fa i{font-style:normal;font-family:var(--fe);color:var(--ac);font-weight:600}
.fa i{color:var(--mute)}

/* OUTRO */
.outro{height:1000px;color:#fff;background:var(--dark)}
.outro>.pic{position:absolute;inset:0;border-radius:0}
.outro .shade{position:absolute;inset:0;background:rgba(0,0,0,.46)}
.outro .txt{position:absolute;left:70px;right:70px;top:50%;transform:translateY(-50%);text-align:center}
.outro .en{color:rgba(255,255,255,.85)}
.outro .lead{color:rgba(255,255,255,.86)}
.outro .rule{background:#fff;opacity:.7}
.outro.noimg{height:auto}
.outro.noimg .txt{position:static;transform:none;padding:170px 70px}

/* NOTICE */
.notice{padding:110px 70px 120px}
.ntit{font-family:var(--fh);font-weight:var(--hw);font-size:calc(32px*var(--s));letter-spacing:var(--tr);padding-bottom:28px;border-bottom:1.5px solid var(--ink)}
.nlist{list-style:none;margin-top:30px}
.nlist li{position:relative;padding-left:24px;margin-top:14px;color:var(--sub);font-size:calc(20px*var(--s));line-height:1.75}
.nlist li::before{content:"";position:absolute;left:4px;top:calc(.87em - 2px);width:5px;height:5px;border-radius:50%;background:var(--mute)}
`;
  }

  const PREVIEW_CSS = `
[data-sid]{cursor:pointer}
[data-sid]:hover{outline:4px solid rgba(64,120,255,.55);outline-offset:-4px}
[data-sid].sel{outline:4px solid #3f74ff;outline-offset:-4px}
html::-webkit-scrollbar{width:0}`;

  /* ───────── 섹션 렌더러 ───────── */
  function R(type, d, x) {
    const pic = (i, cls = "", style = "") => {
      const url = x.img(i);
      if (url) return `<div class="pic ${cls}" style="${style}"><img src="${esc(url)}" style="object-position:${esc(x.pos(i))}"></div>`;
      return x.preview ? `<div class="pic ph ${cls}" style="${style}">PHOTO ${i == null ? "" : (Number(i) + 1)}</div>` : "";
    };
    const head = (cls = "c") => `<div class="${cls}">${d.label ? `<span class="en">${T(d.label)}</span>` : ""}${d.title ? `<h2 class="h2">${T(d.title)}</h2>` : ""}</div>`;
    switch (type) {
      case "hero": {
        if (d.layout === "stack") return `<section class="sec stack"><div class="txt">${d.eyebrow ? `<span class="en">${T(d.eyebrow)}</span>` : ""}<h1 class="h1">${T(d.title)}</h1><span class="rule"></span>${d.subtitle ? `<p class="sub">${T(d.subtitle)}</p>` : ""}</div>${pic(d.image)}</section>`;
        return `<section class="sec cover">${pic(d.image)}<div class="shade"></div><div class="txt">${d.eyebrow ? `<span class="en">${T(d.eyebrow)}</span>` : ""}<h1 class="h1">${T(d.title)}</h1>${d.subtitle ? `<p class="sub">${T(d.subtitle)}</p>` : ""}<span class="rule"></span></div></section>`;
      }
      case "intro":
        return `<section class="sec pad c intro">${head()}<span class="rule"></span>${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}${pic(d.image)}</section>`;
      case "points":
        return `<section class="sec pad c paper">${head()}<div class="plist">${(d.items || []).map((it, i) => `<div class="pitem"><div class="pnum">${pad2(i + 1)}</div><div><div class="ptit">${T(it.title)}</div>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div></div>`).join("")}</div></section>`;
      case "feature": {
        const checks = lines(d.bullets);
        const ul = checks.length ? `<ul class="checks">${checks.map(c => `<li>${T(c)}</li>`).join("")}</ul>` : "";
        if (d.layout === "inset") return `<section class="sec pad fi">${head("")}${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}${ul}${pic(d.image)}</section>`;
        return `<section class="sec fw">${pic(d.image)}<div class="pad c">${head()}${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}${ul}</div></section>`;
      }
      case "gallery": {
        const ims = (d.images && d.images.length) ? d.images : (x.preview ? [null, null, null] : []);
        if (!ims.length && !x.preview) return "";
        const rest = ims.length - 1;
        return `<section class="sec gal c dark">${head()}<div class="ggrid">${ims.map((i, k) => pic(i, (k === 0 || (rest % 2 === 1 && k === ims.length - 1)) ? "wide" : "")).join("")}</div></section>`;
      }
      case "options": {
        const items = d.items || [];
        const anyImg = items.some(it => it.image != null && (x.img(it.image) || x.preview));
        return `<section class="sec pad c">${head()}${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}<div class="ogrid ${items.length === 1 ? "solo" : ""}">${items.map(it => `<div class="ocard">${anyImg && it.image != null ? pic(it.image) : ""}<div class="ob"><div class="oname">${T(it.name)}</div>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div></div>`).join("")}</div></section>`;
      }
      case "spec":
        return `<section class="sec pad c spec">${head()}${d.image != null ? pic(d.image) : ""}<table class="tbl">${(d.rows || []).filter(r => r.k || r.v).map(r => `<tr><th>${T(r.k)}</th><td>${T(r.v)}</td></tr>`).join("")}</table></section>`;
      case "compare":
        return `<section class="sec pad c paper">${head()}<table class="cmp"><thead><tr><th></th><th class="us">${T(d.colA)}</th><th>${T(d.colB)}</th></tr></thead><tbody>${(d.rows || []).map(r => `<tr><td class="lb">${T(r.label)}</td><td class="us">${T(r.a)}</td><td class="ot">${T(r.b)}</td></tr>`).join("")}</tbody></table></section>`;
      case "steps":
        return `<section class="sec pad c paper">${head()}<div class="slist">${(d.items || []).map((it, i) => `<div class="sitem"><div class="snum">${pad2(i + 1)}</div><div><div class="stit">${T(it.title)}</div>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div></div>`).join("")}</div></section>`;
      case "faq":
        return `<section class="sec pad c">${head()}<div class="flist">${(d.items || []).map(it => `<div class="fitem"><div class="fq"><i>Q</i><span>${T(it.q)}</span></div><div class="fa"><i>A</i><span>${T(it.a)}</span></div></div>`).join("")}</div></section>`;
      case "outro": {
        const has = d.image != null && (x.img(d.image) || x.preview);
        const inner = `<div class="txt">${d.eyebrow ? `<span class="en">${T(d.eyebrow)}</span>` : ""}<h2 class="h2">${T(d.title)}</h2>${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}<span class="rule"></span></div>`;
        return has ? `<section class="sec outro">${pic(d.image)}<div class="shade"></div>${inner}</section>` : `<section class="sec outro noimg">${inner}</section>`;
      }
      case "notice":
        return `<section class="sec notice paper"><div class="ntit">${T(d.title)}</div><ul class="nlist">${lines(d.items).map(l => `<li>${T(l)}</li>`).join("")}</ul></section>`;
    }
    return "";
  }

  /* opts: { assetBase: 앱 루트 URL(끝에 /), imageUrl: (path)=>url, preview: bool, selected: id } */
  function buildPage(project, opts) {
    const th = D.THEMES.find(t => t.id === project.theme) || D.THEMES[0];
    const fp = D.FONT_PAIRS.find(f => f.id === project.fontPair) || D.FONT_PAIRS[0];
    const ims = project.images || [];
    const x = {
      preview: !!opts.preview,
      img: i => (i == null || !ims[i]) ? null : opts.imageUrl(ims[i].path),
      pos: i => (ims[i] && ims[i].pos) || "50% 50%",
    };
    let n = 0;
    const body = (project.sections || []).filter(s => s.enabled).map(s => {
      const html = R(s.type, s.data || {}, x);
      if (!html) return "";
      n++;
      const sheet = `${pad2(n)}_${(SECTION_TYPES[s.type] || { name: s.type }).name}`;
      return html.replace(/^<section /, `<section data-sheet="${esc(sheet)}" data-sid="${s.id}"${opts.selected === s.id ? ' data-selected="1"' : ""} `);
    }).join("\n");
    return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(project.product && project.product.name || "상세페이지")}</title>
${D.fontLinks(fp, opts.assetBase)}
<style>${css(th, fp, project.accent, project.scale || 1)}${opts.preview ? PREVIEW_CSS : ""}</style></head><body>
${body}
</body></html>`;
  }

  const api = { SECTION_TYPES, buildPage, buildSections, defaultData, newProject, findCat, lines, splitPair, uid };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
