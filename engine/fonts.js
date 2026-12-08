/* 폰트 (모두 SIL OFL 1.1 – 상업적 이용 가능, 프로그램에 내장) */
(function (root) {
  const fs = (pkg, ws) => ws.map(w => `assets/fonts/@fontsource/${pkg}/${w}.css`);
  const FONT_FILES = {
    "Pretendard":          ["assets/fonts/pretendard/dist/web/static/pretendard.css"],
    "Noto Serif KR":       fs("noto-serif-kr", [300, 500, 700]),
    "Noto Sans KR":        fs("noto-sans-kr", [400, 500, 700]),
    "Nanum Myeongjo":      fs("nanum-myeongjo", [400, 700, 800]),
    "Nanum Gothic":        fs("nanum-gothic", [400, 700, 800]),
    "Gothic A1":           fs("gothic-a1", [400, 500, 700, 800]),
    "IBM Plex Sans KR":    fs("ibm-plex-sans-kr", [400, 500, 700]),
    "Hahmlet":             fs("hahmlet", [300, 500, 700]),
    "Song Myung":          fs("song-myung", [400]),
    "Gowun Batang":        fs("gowun-batang", [400, 700]),
    "Gowun Dodum":         fs("gowun-dodum", [400]),
    "Sunflower":           fs("sunflower", [300, 500, 700]),
    "Black Han Sans":      fs("black-han-sans", [400]),
    "Do Hyeon":            fs("do-hyeon", [400]),
    "Jua":                 fs("jua", [400]),
    "Gaegu":               fs("gaegu", [400, 700]),
    "Yeon Sung":           fs("yeon-sung", [400]),
    "Nanum Pen Script":    fs("nanum-pen-script", [400]),
    "Cormorant Garamond":  fs("cormorant-garamond", [400, 500, 600]),
    "Playfair Display":    fs("playfair-display", [400, 600, 700]),
    "Bodoni Moda":         fs("bodoni-moda", [400, 500, 700]),
    "DM Serif Display":    fs("dm-serif-display", [400]),
    "Italiana":            fs("italiana", [400]),
    "Montserrat":          fs("montserrat", [400, 500, 600, 700]),
    "Josefin Sans":        fs("josefin-sans", [400, 600]),
  };

  /* 개별 선택용 목록. kind: serif(명조) sans(고딕) display(개성) hand(손글씨) / ko: 한글 지원 / w: [가는, 굵은] */
  const FONTS = [
    { f: "Pretendard",         name: "프리텐다드",    kind: "sans",    ko: 1, w: [400, 700] },
    { f: "Noto Sans KR",       name: "본고딕",        kind: "sans",    ko: 1, w: [400, 700] },
    { f: "Nanum Gothic",       name: "나눔고딕",      kind: "sans",    ko: 1, w: [400, 800] },
    { f: "Gothic A1",          name: "고딕 A1",       kind: "sans",    ko: 1, w: [400, 800] },
    { f: "IBM Plex Sans KR",   name: "IBM 플렉스",    kind: "sans",    ko: 1, w: [400, 700] },
    { f: "Gowun Dodum",        name: "고운돋움",      kind: "sans",    ko: 1, w: [400, 400] },
    { f: "Sunflower",          name: "해바라기",      kind: "sans",    ko: 1, w: [300, 700] },
    { f: "Noto Serif KR",      name: "본명조",        kind: "serif",   ko: 1, w: [300, 700] },
    { f: "Nanum Myeongjo",     name: "나눔명조",      kind: "serif",   ko: 1, w: [400, 800] },
    { f: "Hahmlet",            name: "함렛",          kind: "serif",   ko: 1, w: [300, 700] },
    { f: "Gowun Batang",       name: "고운바탕",      kind: "serif",   ko: 1, w: [400, 700] },
    { f: "Song Myung",         name: "송명",          kind: "serif",   ko: 1, w: [400, 400] },
    { f: "Black Han Sans",     name: "검은고딕",      kind: "display", ko: 1, w: [400, 400] },
    { f: "Do Hyeon",           name: "도현",          kind: "display", ko: 1, w: [400, 400] },
    { f: "Jua",                name: "주아",          kind: "display", ko: 1, w: [400, 400] },
    { f: "Yeon Sung",          name: "연성",          kind: "hand",    ko: 1, w: [400, 400] },
    { f: "Gaegu",              name: "개구",          kind: "hand",    ko: 1, w: [400, 700] },
    { f: "Nanum Pen Script",   name: "나눔손글씨 펜", kind: "hand",    ko: 1, w: [400, 400] },
    { f: "Cormorant Garamond", name: "Cormorant",     kind: "serif",   ko: 0, w: [400, 600] },
    { f: "Playfair Display",   name: "Playfair",      kind: "serif",   ko: 0, w: [400, 700] },
    { f: "Bodoni Moda",        name: "Bodoni",        kind: "serif",   ko: 0, w: [400, 700] },
    { f: "DM Serif Display",   name: "DM Serif",      kind: "serif",   ko: 0, w: [400, 400] },
    { f: "Italiana",           name: "Italiana",      kind: "display", ko: 0, w: [400, 400] },
    { f: "Montserrat",         name: "Montserrat",    kind: "sans",    ko: 0, w: [400, 700] },
    { f: "Josefin Sans",       name: "Josefin",       kind: "sans",    ko: 0, w: [400, 600] },
  ];

  /* head: 제목 / body: 본문 / en: 영문 장식 */
  const FONT_PAIRS = [
    { id: "gallery",   name: "갤러리 명조",   desc: "프리미엄 · 갤러리 · 웨딩",    head: "Noto Serif KR",    body: "Pretendard",       en: "Cormorant Garamond", headWeight: 500, track: "-0.02em" },
    { id: "modern",    name: "모던 고딕",     desc: "깔끔함 · 테크 · 브랜드",      head: "Pretendard",       body: "Pretendard",       en: "Montserrat",         headWeight: 700, track: "-0.035em" },
    { id: "classic",   name: "클래식 명조",   desc: "전통 · 한식 · 고급 식품",     head: "Nanum Myeongjo",   body: "Noto Sans KR",     en: "Playfair Display",   headWeight: 700, track: "-0.03em" },
    { id: "editorial", name: "에디토리얼",    desc: "매거진 · 패션 · 뷰티",        head: "Hahmlet",          body: "Pretendard",       en: "Bodoni Moda",        headWeight: 500, track: "-0.03em" },
    { id: "luxe",      name: "럭셔리 세리프", desc: "주얼리 · 향수 · 하이엔드",    head: "Song Myung",       body: "Noto Sans KR",     en: "Italiana",           headWeight: 400, track: "-0.01em" },
    { id: "poetic",    name: "감성 바탕",     desc: "리빙 · 캔들 · 내추럴",        head: "Gowun Batang",     body: "Pretendard",       en: "Cormorant Garamond", headWeight: 700, track: "-0.02em" },
    { id: "clean",     name: "클린 산스",     desc: "생활용품 · 가전 · 신뢰",      head: "Gothic A1",        body: "Gothic A1",        en: "Josefin Sans",       headWeight: 800, track: "-0.04em" },
    { id: "plex",      name: "테크니컬",      desc: "디지털 · 스펙 중심",          head: "IBM Plex Sans KR", body: "IBM Plex Sans KR", en: "Montserrat",         headWeight: 700, track: "-0.03em" },
    { id: "soft",      name: "부드러운 돋움", desc: "유아 · 반려동물 · 뷰티",      head: "Gowun Dodum",      body: "Gowun Dodum",      en: "Montserrat",         headWeight: 400, track: "-0.02em" },
    { id: "sunny",     name: "해바라기",      desc: "푸드 · 키즈 · 밝은 톤",       head: "Sunflower",        body: "Pretendard",       en: "Josefin Sans",       headWeight: 700, track: "-0.02em" },
    { id: "impact",    name: "임팩트",        desc: "할인 · 스포츠 · 강한 메시지", head: "Black Han Sans",   body: "Pretendard",       en: "Montserrat",         headWeight: 400, track: "-0.01em" },
    { id: "casual",    name: "캐주얼",        desc: "간식 · 생활용품 · 친근함",    head: "Do Hyeon",         body: "Noto Sans KR",     en: "Montserrat",         headWeight: 400, track: "-0.01em" },
    { id: "cute",      name: "귀여운",        desc: "디저트 · 문구 · 키즈",        head: "Jua",              body: "Gowun Dodum",      en: "Josefin Sans",       headWeight: 400, track: "-0.01em" },
    { id: "hand",      name: "손글씨",        desc: "수제 · 감성 · 선물",          head: "Yeon Sung",        body: "Pretendard",       en: "DM Serif Display",   headWeight: 400, track: "0em" },
  ];

  /* project.fonts = {head, body, en} 이 있으면 조합보다 우선 */
  function resolvePair(project) {
    const base = FONT_PAIRS.find(f => f.id === project.fontPair) || FONT_PAIRS[0];
    const c = project.fonts || {};
    const pair = { ...base, head: c.head || base.head, body: c.body || base.body, en: c.en || base.en };
    if (c.head && c.head !== base.head) {
      const meta = FONTS.find(x => x.f === c.head);
      pair.headWeight = meta ? (meta.kind === "serif" ? Math.min(meta.w[1], meta.w[0] + 200) : meta.w[1]) : 500;
      pair.track = meta && meta.kind === "hand" ? "0em" : "-0.025em";
    }
    return pair;
  }

  function fontLinks(pair, assetBase) {
    const fams = [...new Set([pair.head, pair.body, pair.en, "Pretendard"])];
    return fams.flatMap(f => FONT_FILES[f] || []).map(p => `<link rel="stylesheet" href="${assetBase}${p}">`).join("\n");
  }

  const api = { FONT_FILES, FONTS, FONT_PAIRS, fontLinks, resolvePair };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
