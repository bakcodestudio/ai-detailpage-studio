/* 레퍼런스 상세페이지를 AI가 읽을 수 있는 조각 이미지로 준비 */
const { BrowserWindow, nativeImage } = require("electron");
const { toJpegB64 } = require("./ai");

const TILE_H = 1500;     // 860px 폭 기준 조각 높이
const MAX_TILES = 18;
const wait = ms => new Promise(r => setTimeout(r, ms));

// 너무 많으면 고르게 추려서 전체 흐름을 유지
function sample(list, max) {
  if (list.length <= max) return list;
  return Array.from({ length: max }, (_, i) => list[Math.round(i * (list.length - 1) / (max - 1))]);
}

/* 캡처 이미지 파일들 (긴 세로 이미지는 자동으로 잘라 씀) */
function tilesFromFiles(paths) {
  const tiles = [];
  for (const p of paths) {
    let img = nativeImage.createFromPath(p);
    if (img.isEmpty()) continue;
    let { width, height } = img.getSize();
    if (width > 860) { img = img.resize({ width: 860, height: Math.round(height * 860 / width), quality: "good" }); ({ width, height } = img.getSize()); }
    const step = Math.round(TILE_H * width / 860);
    for (let y = 0; y < height; y += step) {
      const h = Math.min(step, height - y);
      if (h < 120 && y > 0) break;
      tiles.push(img.crop({ x: 0, y, width, height: h }));
    }
  }
  return sample(tiles, MAX_TILES).map(t => toJpegB64(t, 1500));
}

/* 웹 주소: 화면 밖 창에서 열고 끝까지 스크롤해 지연 로딩 사진을 불러온 뒤 조각 캡처 */
async function tilesFromUrl(url, onProgress = () => {}) {
  if (!/^https?:\/\//i.test(url)) throw new Error("http:// 또는 https:// 로 시작하는 주소를 넣어 주세요.");
  const W = 1100, VH = 1400;
  const win = new BrowserWindow({
    show: false, x: -32000, y: -32000, width: W, height: VH, useContentSize: true, frame: false, skipTaskbar: true, focusable: false, opacity: 0,
    webPreferences: { sandbox: true, contextIsolation: true, backgroundThrottling: false, javascript: true },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.setAudioMuted(true);
  const dbg = win.webContents.debugger;
  try {
    onProgress("페이지를 여는 중…");
    await Promise.race([win.loadURL(url, { userAgent: win.webContents.getUserAgent().replace(/Electron\/\S+ /, "") }), wait(30000)]);
    win.showInactive();
    await wait(2000);
    const js = s => win.webContents.executeJavaScript(s, true);
    onProgress("사진을 불러오려고 끝까지 내려보는 중…");
    let last = 0;
    for (let i = 0; i < 120; i++) {
      const h = await js(`(()=>{window.scrollBy(0, ${VH * 0.8});return document.documentElement.scrollHeight})()`);
      await wait(350);
      const y = await js("window.scrollY + innerHeight");
      if (y >= h - 5 && h === last) break;
      last = h;
      if (h > 60000) break;
    }
    await js("window.scrollTo(0,0)"); await wait(800);
    const total = Math.min(await js("document.documentElement.scrollHeight"), 60000);
    if (total < 600) throw new Error("페이지 내용을 읽지 못했습니다. 로그인·보안 확인이 필요한 페이지는 화면 캡처 이미지를 대신 넣어 주세요.");
    dbg.attach("1.3");
    const tiles = [];
    const step = Math.round(TILE_H * W / 860);
    for (let y = 0; y < total; y += step) {
      const h = Math.min(step, total - y);
      const { data } = await dbg.sendCommand("Page.captureScreenshot", { format: "jpeg", quality: 80, captureBeyondViewport: true, clip: { x: 0, y, width: W, height: h, scale: 1 } });
      tiles.push(nativeImage.createFromBuffer(Buffer.from(data, "base64")));
      onProgress(`화면 캡처 ${Math.min(100, Math.round((y + h) / total * 100))}%`);
    }
    return sample(tiles, MAX_TILES).map(t => toJpegB64(t, 1500));
  } finally {
    try { dbg.detach(); } catch {}
    win.destroy();
  }
}

module.exports = { tilesFromFiles, tilesFromUrl };
