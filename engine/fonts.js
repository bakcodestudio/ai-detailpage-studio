/* 폰트 조합 (모두 SIL OFL 1.1 – 상업적 이용 가능, 프로그램에 내장) */
(function (root) {
  const FONT_FILES = {
    "Pretendard":          ["assets/fonts/pretendard/dist/web/static/pretendard.css"],
    "Noto Serif KR":       ["300", "500", "700"].map(w => `assets/fonts/@fontsource/noto-serif-kr/${w}.css`),
    "Noto Sans KR":        ["400", "500", "700"].map(w => `assets/fonts/@fontsource/noto-sans-kr/${w}.css`),
    "Nanum Myeongjo":      ["400", "700", "800"].map(w => `assets/fonts/@fontsource/nanum-myeongjo/${w}.css`),
    "Gowun Batang":        ["400", "700"].map(w => `assets/fonts/@fontsource/gowun-batang/${w}.css`),
    "Gowun Dodum":         ["400"].map(w => `assets/fonts/@fontsource/gowun-dodum/${w}.css`),
    "Black Han Sans":      ["400"].map(w => `assets/fonts/@fontsource/black-han-sans/${w}.css`),
    "Do Hyeon":            ["400"].map(w => `assets/fonts/@fontsource/do-hyeon/${w}.css`),
    "Cormorant Garamond":  ["400", "500", "600"].map(w => `assets/fonts/@fontsource/cormorant-garamond/${w}.css`),
    "Playfair Display":    ["400", "600", "700"].map(w => `assets/fonts/@fontsource/playfair-display/${w}.css`),
    "Montserrat":          ["400", "500", "600", "700"].map(w => `assets/fonts/@fontsource/montserrat/${w}.css`),
  };

  /* head: 제목 / body: 본문 / en: 영문 장식
     headWeight: 제목 굵기, headLight: 제목 첫 줄을 가볍게 쓰는지, enCase: 영문 대문자 */
  const FONT_PAIRS = [
    { id: "gallery",  name: "갤러리 명조",  desc: "프리미엄 · 갤러리 · 웨딩",      head: "Noto Serif KR",  body: "Pretendard",   en: "Cormorant Garamond", headWeight: 500, track: "-0.02em" },
    { id: "modern",   name: "모던 고딕",    desc: "깔끔함 · 테크 · 브랜드",        head: "Pretendard",     body: "Pretendard",   en: "Montserrat",         headWeight: 700, track: "-0.035em" },
    { id: "classic",  name: "클래식 명조",  desc: "전통 · 한식 · 고급 식품",       head: "Nanum Myeongjo", body: "Noto Sans KR", en: "Playfair Display",   headWeight: 700, track: "-0.03em" },
    { id: "poetic",   name: "감성 바탕",    desc: "리빙 · 캔들 · 내추럴",          head: "Gowun Batang",   body: "Pretendard",   en: "Cormorant Garamond", headWeight: 700, track: "-0.02em" },
    { id: "soft",     name: "부드러운 돋움", desc: "유아 · 반려동물 · 뷰티",        head: "Gowun Dodum",    body: "Gowun Dodum",  en: "Montserrat",         headWeight: 400, track: "-0.02em" },
    { id: "impact",   name: "임팩트",       desc: "할인 · 스포츠 · 강한 메시지",   head: "Black Han Sans", body: "Pretendard",   en: "Montserrat",         headWeight: 400, track: "-0.01em" },
    { id: "casual",   name: "캐주얼",       desc: "간식 · 생활용품 · 친근함",      head: "Do Hyeon",       body: "Noto Sans KR", en: "Montserrat",         headWeight: 400, track: "-0.01em" },
  ];

  function fontLinks(pair, assetBase) {
    const fams = [...new Set([pair.head, pair.body, pair.en])];
    return fams.flatMap(f => FONT_FILES[f] || []).map(p => `<link rel="stylesheet" href="${assetBase}${p}">`).join("\n");
  }

  const api = { FONT_FILES, FONT_PAIRS, fontLinks };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
