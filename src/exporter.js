/* 상세페이지 HTML → 섹션별 JPG + 전체 1장 (숨김 창 + Chrome DevTools 캡처) */
const { BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const W = 860;
const wait = ms => new Promise(r => setTimeout(r, ms));

async function exportPage({ html, outDir, scale = 2, quality = 92, tmpDir, onProgress = () => {} }) {
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmp = path.join(tmpDir, "export.html");
  fs.writeFileSync(tmp, html, "utf8");

  // 숨김 창은 화면을 그리지 않아 캡처가 멈추므로, 화면 밖에 투명한 창을 띄워서 렌더링
  const win = new BrowserWindow({
    show: false, x: -32000, y: -32000, width: W, height: 1000, useContentSize: true,
    frame: false, skipTaskbar: true, focusable: false, opacity: 0, resizable: false,
    webPreferences: { backgroundThrottling: false, sandbox: true, contextIsolation: true },
  });
  const dbg = win.webContents.debugger;
  try {
    await win.loadFile(tmp);
    win.showInactive();
    // 폰트와 사진이 모두 그려질 때까지 대기
    await win.webContents.executeJavaScript(`(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));return 1})()`);
    await wait(300);

    dbg.attach("1.3");
    const send = (m, p) => dbg.sendCommand(m, p);
    const measure = async () => JSON.parse(await win.webContents.executeJavaScript(
      `JSON.stringify([...document.querySelectorAll('[data-sheet]')].map(e=>{const r=e.getBoundingClientRect();return{name:e.dataset.sheet,top:Math.round(r.top+scrollY),height:Math.round(r.height)}}))`));

    const shoot = async (s, sc, q) => {
      const { data } = await send("Page.captureScreenshot", {
        format: "jpeg", quality: q, captureBeyondViewport: true, fromSurface: true,
        clip: { x: 0, y: s.top, width: W, height: s.height, scale: 1 },
      });
      return data;
    };
    const setScale = async (sc) => {
      await send("Emulation.setDeviceMetricsOverride", { width: W, height: 1000, deviceScaleFactor: sc, mobile: false });
      await wait(250);
    };

    const sections = await measure();
    if (!sections.length) throw new Error("내보낼 섹션이 없습니다.");
    const dir = path.join(outDir, `${W * scale}px`);
    fs.mkdirSync(dir, { recursive: true });
    const total = sections.length * 2 + 1;
    let step = 0;

    // 1) 업로드용 섹션 이미지 (선택한 배율)
    await setScale(scale);
    const files = [];
    for (const s of sections) {
      const b64 = await shoot(s, scale, quality);
      const f = path.join(dir, `${safe(s.name)}.jpg`);
      fs.writeFileSync(f, Buffer.from(b64, "base64"));
      files.push(f);
      onProgress(++step / total, `${s.name} 저장`);
    }

    // 2) 전체 한 장 (860px 1배율, 캔버스로 이어붙임 → 스마트스토어 단일 이미지용)
    await setScale(1);
    const parts = [];
    for (const s of sections) { parts.push(await shoot(s, 1, 90)); onProgress(++step / total, "전체 이미지 준비"); }
    // 캔버스 한계(약 32,000px)를 넘으면 섹션 경계에서 나눠 여러 장으로
    const groups = [[]]; let acc = 0;
    sections.forEach((s, i) => {
      if (acc + s.height > 30000 && groups[groups.length - 1].length) { groups.push([]); acc = 0; }
      groups[groups.length - 1].push(parts[i]); acc += s.height;
    });
    const fulls = [];
    for (let k = 0; k < groups.length; k++) {
      const fullB64 = await win.webContents.executeJavaScript(`(async()=>{
        const parts=${JSON.stringify(groups[k])};
        const imgs=await Promise.all(parts.map(b=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/jpeg;base64,'+b})));
        const h=imgs.reduce((a,i)=>a+i.naturalHeight,0);
        const c=document.createElement('canvas');c.width=${W};c.height=h;
        const g=c.getContext('2d');let y=0;for(const i of imgs){g.drawImage(i,0,y);y+=i.naturalHeight}
        return c.toDataURL('image/jpeg',0.9).split(',')[1];
      })()`);
      const f = path.join(outDir, groups.length > 1 ? `00_전체_상세페이지_${k + 1}.jpg` : "00_전체_상세페이지.jpg");
      fs.writeFileSync(f, Buffer.from(fullB64, "base64"));
      fulls.push(f);
    }
    onProgress(1, "완료");
    const totalH = sections.reduce((a, s) => a + s.height, 0);
    return { dir: outDir, full: fulls[0], fulls, files, count: sections.length, height: totalH, heightScaled: totalH * scale };
  } finally {
    try { dbg.detach(); } catch {}
    win.destroy();
  }
}

const safe = s => String(s).replace(/[\\/:*?"<>|]/g, "_").trim();

module.exports = { exportPage, safe };
