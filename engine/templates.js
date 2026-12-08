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
    /* ── 프리미엄 섹션 ── */
    chapter: { name: "챕터 구분", desc: "큰 번호로 흐름을 나누는 장면 전환",
               fields: [{ k: "tone", label: "배경", type: "select", options: [["dark", "다크"], ["paper", "연한 배경"], ["light", "기본 배경"]] },
                        { k: "no", label: "번호", type: "text" }, F.label, F.title, F.body] },
    quote:   { name: "인용 · 선언문", desc: "브랜드 철학을 한 문장으로",
               fields: [{ k: "quote", label: "문장", type: "textarea", rows: 3 }, { k: "by", label: "서명 · 출처", type: "text" }, F.image] },
    split:   { name: "2단 구성", desc: "사진 반 + 글 반",
               fields: [{ k: "side", label: "사진 위치", type: "select", options: [["left", "왼쪽"], ["right", "오른쪽"]] }, F.label, F.title, F.body, F.image] },
    fullimage: { name: "풀 사진", desc: "화면을 가득 채우는 연출 컷",
               fields: [{ k: "height", label: "비율", type: "select", options: [["tall", "세로로 길게"], ["wide", "가로로 넓게"]] }, { k: "caption", label: "캡션", type: "text" }, F.image] },
    details: { name: "클로즈업", desc: "큰 사진 + 원형 디테일 컷",
               fields: [F.label, F.title, F.image, { k: "items", label: "디테일", type: "list", item: [{ k: "title", label: "제목" }, { k: "desc", label: "설명", type: "textarea" }, { k: "image", label: "사진", type: "image" }] }] },
    scenes:  { name: "사용 장면", desc: "라이프스타일 카드",
               fields: [F.label, F.title, { k: "items", label: "장면", type: "list", item: [{ k: "title", label: "제목" }, { k: "desc", label: "설명", type: "textarea" }, { k: "image", label: "사진", type: "image" }] }] },
    keyfacts:{ name: "핵심 수치", desc: "숫자로 보여주는 강점 (입력한 사실만)",
               fields: [F.label, F.title, { k: "items", label: "수치", type: "list", item: [{ k: "value", label: "숫자 · 핵심어" }, { k: "label", label: "설명" }] }] },
    recommend: { name: "추천 대상", desc: "이런 분께 추천해요",
               fields: [F.label, F.title, { k: "items", label: "추천 문구 (줄마다 하나)", type: "lines" }] },
    package: { name: "구성품", desc: "박스 안에 들어있는 것",
               fields: [F.label, F.title, F.image, { k: "items", label: "구성품", type: "list", item: [{ k: "name", label: "이름" }, { k: "desc", label: "설명" }] }] },
    promise: { name: "약속 · 서비스", desc: "포장 · 검수 · 응대 약속",
               fields: [F.label, F.title, { k: "items", label: "약속", type: "list", item: [{ k: "title", label: "제목" }, { k: "desc", label: "설명", type: "textarea" }] }] },
    layers:  { name: "구조 · 레이어", desc: "소재가 쌓인 구조도",
               fields: [F.label, F.title, { k: "items", label: "레이어 (위에서부터)", type: "list", item: [{ k: "name", label: "이름" }, { k: "desc", label: "설명" }] }] },
  };

  /* 디자인에서 직접 고를 수 있는 모든 색 */
  const PALETTE_KEYS = [
    ["bg", "기본 배경"], ["paper", "보조 배경"], ["cream", "카드 · 사진 빈칸"], ["ink", "제목 · 본문 글자"],
    ["sub", "보조 글자"], ["mute", "흐린 글자"], ["line", "구분선"], ["accent", "포인트 컬러"],
    ["dark", "다크 섹션 배경"], ["onDark", "다크 섹션 글자"], ["onDarkSub", "다크 섹션 보조 글자"],
  ];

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
      case "chapter": return { tone: n % 2 ? "paper" : "dark", no: pad2(n + 1), label: "CHAPTER", title: ["선택의 기준이\n달라집니다", "디테일이 만드는\n분명한 차이", "오래 곁에 두는\n이유"][n % 3], body: "" };
      case "quote": return { quote: `좋은 것은 오래 곁에 두고 싶어집니다.\n**${p.name ? josa(name, "은", "는") : "이 상품은"}** 그 마음에서 시작했습니다.`, by: p.brand || "", image: null };
      case "split": { const f = feats[n + 2] || feats[n] || ["디테일 포인트", ""]; return { side: n % 2 ? "right" : "left", label: `DETAIL ${pad2(n + 1)}`, title: f[0], body: f[1] || "이 디테일이 사용하는 순간을 어떻게 바꾸는지 적어 주세요.", image: 3 + n }; }
      case "fullimage": return { height: n % 2 ? "wide" : "tall", caption: "", image: 1 + n };
      case "details": return { label: "CLOSE UP", title: "가까이 볼수록\n더 분명한 차이", image: 2, items: [{ title: "마감", desc: "", image: 3 }, { title: "소재", desc: "", image: 4 }, { title: "디테일", desc: "", image: 5 }] };
      case "scenes": return { label: "SCENE", title: "일상의 어느 순간에도\n자연스럽게", items: [["일상 속에서", 4], ["특별한 날에", 5], ["소중한 선물로", 6], ["오래도록 곁에", 7]].map(([t, i]) => ({ title: t, desc: "", image: i })) };
      case "keyfacts": { const r = lines(p.specs).map(l => splitPair(l, [": ", ":", " : ", " - "])).slice(0, 4); return { label: "KEY FACTS", title: "숫자로 보는\n" + (p.name ? name : "상품"), items: (r.length ? r.map(([k, v]) => ({ value: v, label: k })) : [{ value: "00", label: "핵심 수치 1" }, { value: "00", label: "핵심 수치 2" }, { value: "00", label: "핵심 수치 3" }]) }; }
      case "recommend": return { label: "RECOMMEND", title: "이런 분께\n추천해요", items: (p.target ? [p.target] : []).concat(["좋은 품질을 오래 쓰고 싶은 분", "선물할 곳을 찾고 있는 분", "디테일까지 꼼꼼히 따지는 분"]).slice(0, 4).join("\n") };
      case "package": return { label: "IN THE BOX", title: "구성품", image: null, items: [{ name: p.name || "본품", desc: "" }, { name: "보증서 · 안내서", desc: "" }] };
      case "promise": return { label: "OUR PROMISE", title: "받는 순간까지\n책임지겠습니다", items: [
        { title: "출고 전 검수", desc: "보내기 전 상품 상태를 한 번 더 확인합니다." },
        { title: "안전한 포장", desc: "파손되지 않도록 꼼꼼하게 포장해 보내드립니다." },
        { title: "친절한 응대", desc: "궁금한 점은 언제든 편하게 문의해 주세요." },
        { title: "교환 · 반품", desc: "문제가 있으면 안내에 따라 빠르게 도와드립니다." }] };
      case "layers": return { label: "STRUCTURE", title: "한 겹 한 겹\n완성도를 쌓았습니다", items: [{ name: "첫 번째 층", desc: "" }, { name: "두 번째 층", desc: "" }, { name: "세 번째 층", desc: "" }] };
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
    return { version: 1, category: cat.id, theme: cat.theme, fontPair: cat.font, accent: "", palette: {}, fonts: {}, scale: 1.1, product: p, images: [], sections: buildSections(p, cat.id) };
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
.ogrid.odd .ocard:last-child{grid-column:span 2}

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

/* CHAPTER */
.chap{padding:180px 70px 170px;text-align:center}
.chap.dark{background:var(--dark);color:var(--od)}
.chap.paper{background:var(--paper)}
.cno{font-family:var(--fe);font-size:calc(150px*var(--s));line-height:1;font-weight:400;color:transparent;-webkit-text-stroke:1.4px var(--ac);letter-spacing:-.02em;margin-bottom:40px}
.chap .lead{max-width:640px;margin-left:auto;margin-right:auto}

/* QUOTE */
.qt{padding:190px 90px;text-align:center;background:var(--paper)}
.qmark{font-family:'Playfair Display',var(--fe);font-size:130px;line-height:.5;height:58px;color:var(--ac)}
.qtext{font-family:var(--fh);font-weight:var(--hw);font-size:calc(38px*var(--s));line-height:1.6;letter-spacing:var(--tr);margin-top:34px}
.qby{display:block;margin-top:46px;font-family:var(--fe);font-size:calc(16px*var(--s));letter-spacing:.3em;color:var(--mute);text-transform:uppercase}
.qt.img{background:var(--dark);color:#fff;padding:230px 90px}
.qt.img>.pic{position:absolute;inset:0;border-radius:0}
.qt.img .shade{position:absolute;inset:0;background:rgba(0,0,0,.52)}
.qt.img .in{position:relative}
.qt.img .qby{color:rgba(255,255,255,.72)}
.qt.img .qmark{color:#fff;opacity:.85}

/* SPLIT */
.split{display:grid;grid-template-columns:1fr 1fr;min-height:780px;background:var(--bg)}
.split.right .spp{order:2}
.spp{position:relative}
.spp .pic{position:absolute;inset:0;border-radius:0}
.spt{padding:100px 54px;display:flex;flex-direction:column;justify-content:center}
.spt .h2{font-size:calc(36px*var(--s))}
.spt .lead{font-size:calc(20px*var(--s));margin-top:28px}
.split+.split{border-top:0}
.split.alt{background:var(--paper)}

/* FULL IMAGE */
.fimg .pic{border-radius:0;aspect-ratio:860/1160}
.fimg.wide .pic{aspect-ratio:860/580}
.fimg .cap{position:absolute;left:0;right:0;bottom:0;padding:140px 60px 54px;background:linear-gradient(transparent,rgba(0,0,0,.55));color:#fff;font-size:calc(19px*var(--s));letter-spacing:.04em;text-align:center}

/* DETAILS */
.dmain{margin-top:90px;aspect-ratio:4/3}
.dgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;margin-top:70px}
.dgrid.c2{grid-template-columns:1fr 1fr;gap:40px 70px;padding:0 40px}
.ditem .pic{aspect-ratio:1/1;border-radius:50%;box-shadow:0 0 0 1px var(--line),0 0 0 9px var(--bg),0 0 0 10px var(--line)}
.dt{margin-top:32px;font-weight:700;font-size:calc(23px*var(--s));letter-spacing:-.03em}
.ditem .desc{font-size:calc(18px*var(--s));margin-top:8px;line-height:1.65}

/* SCENES */
.scg{margin-top:90px;display:grid;grid-template-columns:1fr 1fr;gap:22px;text-align:left}
.scn{background:var(--bg);border-radius:var(--r);overflow:hidden}
.scn .pic{aspect-ratio:4/5;border-radius:0}
.scb{padding:30px 30px 36px}
.scno{display:block;font-family:var(--fe);color:var(--ac);font-size:calc(15px*var(--s));letter-spacing:.24em}
.scb b{display:block;font-size:calc(24px*var(--s));margin-top:10px;letter-spacing:-.03em;line-height:1.45}
.scb .desc{font-size:calc(19px*var(--s))}

/* KEY FACTS */
.kf{margin-top:96px;display:grid;grid-template-columns:1fr 1fr;border-top:1px solid rgba(255,255,255,.16)}
.kf.k3{grid-template-columns:repeat(3,1fr)}
.kfi{padding:60px 18px 56px;border-bottom:1px solid rgba(255,255,255,.16)}
.kf:not(.k3) .kfi:nth-child(odd){border-right:1px solid rgba(255,255,255,.16)}
.kf.k3 .kfi:not(:nth-child(3n)){border-right:1px solid rgba(255,255,255,.16)}
.kv{font-family:var(--fe);font-size:calc(58px*var(--s));line-height:1.15;color:var(--ac);font-weight:500;letter-spacing:-.02em;word-break:keep-all}
.kl{margin-top:16px;color:var(--ods);font-size:calc(19px*var(--s));line-height:1.6}

/* RECOMMEND */
.rec{list-style:none;margin:84px auto 0;max-width:660px;text-align:left;background:var(--paper);border-radius:calc(var(--r) + 6px);padding:26px 52px}
.rec li{display:flex;gap:22px;align-items:flex-start;padding:30px 0;border-bottom:1px dashed var(--line);font-size:calc(23px*var(--s));font-weight:500;line-height:1.55;letter-spacing:-.02em}
.rec li:last-child{border:0}
.rec i{flex:none;width:34px;height:34px;border-radius:50%;background:var(--ac);position:relative;margin-top:2px}
.rec i::after{content:"";position:absolute;left:10px;top:10px;width:13px;height:7px;border-left:2.5px solid #fff;border-bottom:2.5px solid #fff;transform:rotate(-45deg)}

/* PACKAGE */
.pkpic{margin-top:84px;aspect-ratio:3/2}
.pkl{list-style:none;margin-top:60px;text-align:left;display:grid;grid-template-columns:1fr 1fr;gap:0 44px;border-top:1.5px solid var(--ink)}
.pkl li{display:flex;gap:18px;padding:28px 0;border-bottom:1px solid var(--line)}
.pkn{font-family:var(--fe);color:var(--ac);font-size:calc(17px*var(--s));padding-top:5px;letter-spacing:.06em}
.pkl b{font-size:calc(22px*var(--s));letter-spacing:-.03em}
.pkl .desc{margin-top:4px;font-size:calc(18px*var(--s))}

/* PROMISE */
.pm{margin-top:84px;display:grid;grid-template-columns:1fr 1fr;gap:18px;text-align:left}
.pmi{border:1px solid var(--line);border-radius:var(--r);padding:44px 36px 46px;background:var(--bg)}
.pmn{width:56px;height:56px;border-radius:50%;background:var(--paper);color:var(--ac);font-family:var(--fe);display:flex;align-items:center;justify-content:center;font-size:calc(18px*var(--s));margin-bottom:28px;font-weight:500}
.pmi b{font-size:calc(24px*var(--s));letter-spacing:-.03em}
.pmi .desc{font-size:calc(19px*var(--s))}

/* LAYERS */
.lyr{margin-top:96px;text-align:left}
.ly{display:grid;grid-template-columns:340px 1fr;align-items:center;gap:46px;margin-top:-4px}
.lyb{height:92px;transform:perspective(700px) rotateX(56deg);border-radius:8px;background:color-mix(in srgb,var(--ac) calc(22% + var(--i) * 19%),var(--paper));box-shadow:0 22px 26px rgba(0,0,0,.13),inset 0 1px 0 rgba(255,255,255,.5)}
.lyt b{display:block;font-size:calc(24px*var(--s));letter-spacing:-.03em}
.lyt .desc{display:block;margin-top:6px;font-size:calc(19px*var(--s))}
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
        return `<section class="sec pad c">${head()}${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}<div class="ogrid ${items.length === 1 ? "solo" : items.length % 2 ? "odd" : ""}">${items.map(it => `<div class="ocard">${anyImg && it.image != null ? pic(it.image) : ""}<div class="ob"><div class="oname">${T(it.name)}</div>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div></div>`).join("")}</div></section>`;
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
      case "chapter":
        return `<section class="sec chap ${esc(d.tone || "dark")}">${d.no ? `<div class="cno">${T(d.no)}</div>` : ""}${d.label ? `<span class="en">${T(d.label)}</span>` : ""}<h2 class="h2">${T(d.title)}</h2>${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}</section>`;
      case "quote": {
        const has = d.image != null && (x.img(d.image) || x.preview);
        const inner = `<div class="in"><div class="qmark">“</div><p class="qtext">${T(d.quote)}</p>${d.by ? `<span class="qby">${T(d.by)}</span>` : ""}</div>`;
        return has ? `<section class="sec qt img">${pic(d.image)}<div class="shade"></div>${inner}</section>` : `<section class="sec qt">${inner}</section>`;
      }
      case "split": {
        const has = d.image != null && (x.img(d.image) || x.preview);
        const txt = `${d.label ? `<span class="en">${T(d.label)}</span>` : ""}${d.title ? `<h2 class="h2">${T(d.title)}</h2>` : ""}${d.body ? `<p class="lead">${T(d.body)}</p>` : ""}`;
        if (!has) return `<section class="sec pad c">${txt}</section>`;
        return `<section class="sec split ${d.side === "right" ? "right" : ""}"><div class="spp">${pic(d.image)}</div><div class="spt">${txt}</div></section>`;
      }
      case "fullimage": {
        const p = pic(d.image); if (!p) return "";
        return `<section class="sec fimg ${d.height === "wide" ? "wide" : ""}">${p}${d.caption ? `<div class="cap">${T(d.caption)}</div>` : ""}</section>`;
      }
      case "details": {
        const items = d.items || [];
        return `<section class="sec pad c">${head()}${d.image != null ? pic(d.image, "dmain") : ""}<div class="dgrid ${items.length % 2 === 0 ? "c2" : ""}">${items.map(it => `<div class="ditem">${pic(it.image)}<div class="dt">${T(it.title)}</div>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div>`).join("")}</div></section>`;
      }
      case "scenes":
        return `<section class="sec pad c paper">${head()}<div class="scg">${(d.items || []).map((it, i) => `<div class="scn">${pic(it.image)}<div class="scb"><span class="scno">SCENE ${pad2(i + 1)}</span><b>${T(it.title)}</b>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div></div>`).join("")}</div></section>`;
      case "keyfacts": {
        const items = (d.items || []).filter(it => it.value || it.label);
        if (!items.length && !x.preview) return "";
        return `<section class="sec pad c dark">${head()}<div class="kf ${items.length % 3 === 0 ? "k3" : ""}">${items.map(it => `<div class="kfi"><div class="kv">${T(it.value)}</div><div class="kl">${T(it.label)}</div></div>`).join("")}</div></section>`;
      }
      case "recommend":
        return `<section class="sec pad c">${head()}<ul class="rec">${lines(d.items).map(l => `<li><i></i><span>${T(l)}</span></li>`).join("")}</ul></section>`;
      case "package":
        return `<section class="sec pad c paper">${head()}${d.image != null ? pic(d.image, "pkpic") : ""}<ol class="pkl">${(d.items || []).map((it, i) => `<li><span class="pkn">${pad2(i + 1)}</span><div><b>${T(it.name)}</b>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div></li>`).join("")}</ol></section>`;
      case "promise":
        return `<section class="sec pad c">${head()}<div class="pm">${(d.items || []).map((it, i) => `<div class="pmi"><div class="pmn">${pad2(i + 1)}</div><b>${T(it.title)}</b>${it.desc ? `<p class="desc">${T(it.desc)}</p>` : ""}</div>`).join("")}</div></section>`;
      case "layers":
        return `<section class="sec pad c paper">${head()}<div class="lyr">${(d.items || []).map((it, i, a) => `<div class="ly" style="--i:${a.length - 1 - i}"><div class="lyb"></div><div class="lyt"><b>${T(it.name)}</b>${it.desc ? `<span class="desc">${T(it.desc)}</span>` : ""}</div></div>`).join("")}</div></section>`;
      case "notice":
        return `<section class="sec notice paper"><div class="ntit">${T(d.title)}</div><ul class="nlist">${lines(d.items).map(l => `<li>${T(l)}</li>`).join("")}</ul></section>`;
    }
    return "";
  }

  /* opts: { assetBase: 앱 루트 URL(끝에 /), imageUrl: (path)=>url, preview: bool, selected: id } */
  function buildPage(project, opts) {
    const th = resolveTheme(project);
    const fp = D.resolvePair(project);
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

  /* 테마 + 사용자가 고른 색(palette) */
  function resolveTheme(project) {
    const base = D.THEMES.find(t => t.id === project.theme) || D.THEMES[0];
    const pal = {};
    for (const [k, v] of Object.entries(project.palette || {})) if (/^#[0-9a-f]{6}$/i.test(v)) pal[k] = v;
    return { ...base, ...pal };
  }

  /* AI·레퍼런스 분석의 공통 결과 {label,title,body,bullets,items:[{title,desc,value}],photo,photos} → 섹션 데이터 */
  function fromGeneric(type, g, old = {}) {
    const it = g.items || [], b = g.bullets || [], phs = g.photos || [];
    const img = v => (Number.isInteger(v) && v >= 0) ? v : null;
    const main = img(g.photo) ?? (old.image ?? null);
    const kImg = k => img(phs[k]) ?? (old.items && old.items[k] ? (old.items[k].image ?? null) : null);
    const L = g.label || "", Ti = g.title || "", B = g.body || "";
    const o = { ...old };
    switch (type) {
      case "hero": return { ...o, eyebrow: L, title: Ti, subtitle: B, image: main };
      case "intro": case "split": return { ...o, label: L, title: Ti, body: B, image: main };
      case "feature": return { ...o, label: L, title: Ti, body: B, bullets: b.join("\n"), image: main };
      case "points": case "steps": case "promise": return { ...o, label: L, title: Ti, items: it.map(x => ({ title: x.title, desc: x.desc })) };
      case "gallery": { const g2 = phs.map(img).filter(v => v != null); return { ...o, label: L, title: Ti, images: g2.length ? g2 : (old.images || []) }; }
      case "options": return { ...o, label: L, title: Ti, body: B, items: it.map((x, k) => ({ name: x.title, desc: x.desc, image: kImg(k) })) };
      case "spec": return { ...o, label: L, title: Ti, rows: it.map(x => ({ k: x.title, v: x.desc || x.value })) };
      case "compare": return { ...o, label: L, title: Ti, rows: it.map(x => ({ label: x.title, a: x.desc, b: x.value })) };
      case "faq": return { ...o, label: L, title: Ti, items: it.map(x => ({ q: x.title, a: x.desc })) };
      case "outro": return { ...o, eyebrow: L, title: Ti, body: B, image: main };
      case "notice": return { ...o, title: Ti, items: (b.length ? b : it.map(x => x.title)).join("\n") };
      case "chapter": return { ...o, label: L, title: Ti, body: B };
      case "quote": return { ...o, quote: Ti, by: L, image: g.photo === -1 ? null : main };
      case "fullimage": return { ...o, caption: Ti, image: main };
      case "details": case "scenes": return { ...o, label: L, title: Ti, image: main, items: it.map((x, k) => ({ title: x.title, desc: x.desc, image: kImg(k) })) };
      case "keyfacts": return { ...o, label: L, title: Ti, items: it.map(x => ({ value: x.value || x.title, label: x.desc || x.title })) };
      case "recommend": return { ...o, label: L, title: Ti, items: (b.length ? b : it.map(x => x.title)).join("\n") };
      case "package": case "layers": return { ...o, label: L, title: Ti, image: type === "package" ? main : o.image, items: it.map(x => ({ name: x.title, desc: x.desc })) };
    }
    return o;
  }

  /* 판매용 텍스트 원고 */
  function manuscript(project) {
    const strip = s => String(s || "").replace(/\*\*/g, "");
    const out = [`${project.product && project.product.name || "상세페이지"} — 텍스트 원고`, ""];
    let n = 0;
    for (const s of project.sections || []) {
      if (!s.enabled) continue;
      const t = SECTION_TYPES[s.type]; if (!t) continue;
      n++;
      out.push(`■ ${pad2(n)} ${t.name}`);
      const put = (label, v) => { if (v != null && String(v).trim() && typeof v !== "number") out.push(`[${label}]\n${strip(v)}`); };
      for (const f of t.fields) {
        const v = s.data[f.k];
        if (f.type === "list") (v || []).forEach((row, i) => f.item.forEach(sf => { if (sf.type !== "image") put(`${f.label} ${i + 1} · ${sf.label}`, row[sf.k]); }));
        else if (f.type !== "image" && f.type !== "images" && f.type !== "select") put(f.label, v);
      }
      out.push("");
    }
    return out.join("\n");
  }

  const api = { SECTION_TYPES, PALETTE_KEYS, buildPage, buildSections, defaultData, newProject, findCat, lines, splitPair, uid, fromGeneric, manuscript, resolveTheme };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
