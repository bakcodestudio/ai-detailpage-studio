/* 사용하는 폰트(woff2)만 assets/fonts 로 복사 — 설치 파일 용량을 크게 줄임 */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const { FONT_FILES } = require("../engine/fonts.js");
const OUT = path.join(ROOT, "assets", "fonts");
const PRETENDARD_KEEP = /Pretendard-(Regular|Medium|SemiBold|Bold|ExtraBold)\./;

fs.rmSync(OUT, { recursive: true, force: true });
let files = 0, bytes = 0;
for (const rel of new Set(Object.values(FONT_FILES).flat())) {
  const src = path.join(ROOT, "node_modules", rel.replace(/^assets\/fonts\//, ""));
  const dst = path.join(ROOT, rel);
  let css = fs.readFileSync(src, "utf8");
  if (/pretendard/i.test(rel)) {
    // 쓰지 않는 굵기 블록 제거
    css = css.replace(/@font-face\s*{[^}]*}/g, b => PRETENDARD_KEEP.test(b) ? b : "");
  }
  css = css.replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, "")
           .replace(/local\([^)]*\),\s*/g, "");
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, css);
  for (const m of css.matchAll(/url\(([^)]+\.woff2)\)/g)) {
    const from = path.join(path.dirname(src), m[1]);
    const to = path.join(path.dirname(dst), m[1]);
    if (fs.existsSync(to)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    files++; bytes += fs.statSync(to).size;
  }
}
console.log(`fonts: ${files} files, ${(bytes / 1048576).toFixed(1)} MB → assets/fonts`);
