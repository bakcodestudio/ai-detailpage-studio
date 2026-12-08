/* 디자인 테마: 색 체계 + 분위기. 모든 조합은 본문 대비 4.5:1 이상으로 맞춤 */
(function (root) {
  const THEMES = [
    { id: "noir",    name: "갤러리 블랙",  desc: "블랙 · 베이지 · 골드",   bg: "#ffffff", paper: "#f6f3ee", cream: "#efe9e0", ink: "#1b1a19", sub: "#5c5852", mute: "#8f8980", line: "#e3ddd4", accent: "#a8865a", dark: "#161514", onDark: "#ffffff", onDarkSub: "#bdb7ae" },
    { id: "minimal", name: "클린 화이트",  desc: "화이트 · 그레이 · 블루", bg: "#ffffff", paper: "#f4f6f8", cream: "#eaeef3", ink: "#111827", sub: "#4b5563", mute: "#8a94a3", line: "#e2e8f0", accent: "#2f6fed", dark: "#0f172a", onDark: "#ffffff", onDarkSub: "#a9b4c6" },
    { id: "natural", name: "내추럴 우드",  desc: "크림 · 올리브 · 우드",   bg: "#fffdf8", paper: "#f3efe6", cream: "#e9e2d3", ink: "#2d2a24", sub: "#5e584c", mute: "#938b7c", line: "#e2dacb", accent: "#6b7d4f", dark: "#2f3a2a", onDark: "#fbf8f1", onDarkSub: "#c3c8b4" },
    { id: "blush",   name: "소프트 뷰티",  desc: "누드 · 로즈 · 화이트",   bg: "#ffffff", paper: "#fbf2ef", cream: "#f5e4df", ink: "#3a2a2a", sub: "#6e5a58", mute: "#a08d8a", line: "#f0dfda", accent: "#c0646b", dark: "#3a2a2a", onDark: "#fff8f6", onDarkSub: "#dcc3bf" },
    { id: "fresh",   name: "프레시 푸드",  desc: "아이보리 · 토마토 · 그린", bg: "#ffffff", paper: "#fff7ea", cream: "#fdecd2", ink: "#222222", sub: "#555049", mute: "#8e877c", line: "#f0e3cc", accent: "#d9482b", dark: "#1e3a2f", onDark: "#ffffff", onDarkSub: "#b8cdbf" },
    { id: "tech",    name: "테크 다크",    desc: "차콜 · 민트 · 실버",     bg: "#ffffff", paper: "#eef1f5", cream: "#e3e8ee", ink: "#0b0d12", sub: "#4a5160", mute: "#8a92a2", line: "#dde3ea", accent: "#00a396", dark: "#0b0d12", onDark: "#ffffff", onDarkSub: "#9aa3b2" },
    { id: "royal",   name: "로열 그린",    desc: "아이보리 · 딥그린 · 골드", bg: "#fffefa", paper: "#f3f1ea", cream: "#e9e5d8", ink: "#14231d", sub: "#4a5a52", mute: "#87938c", line: "#e1ddcf", accent: "#b08d4f", dark: "#0f2a20", onDark: "#fbf8ef", onDarkSub: "#b9c6bd" },
  ];

  /* 가독성 단계: 스마트스토어는 모바일에서 약 45%로 축소되어 보이므로 본문 24px 이상 권장 */
  const READABILITY = [
    { id: "normal", name: "보통",      scale: 1.0 },
    { id: "large",  name: "크게",      scale: 1.1 },
    { id: "xlarge", name: "아주 크게", scale: 1.2 },
  ];

  const api = { THEMES, READABILITY };
  root.DPE = Object.assign(root.DPE || {}, api);
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
