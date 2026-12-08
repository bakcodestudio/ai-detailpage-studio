/* 상세페이지 HTML → 섹션별 JPG + 전체 1장 (숨김 창 + Chrome DevTools 캡처) */
const { BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");
const { sectionPsd, fullPsd } = require("./psd");

const W = 860;
const wait = ms => new Promise(r => setTimeout(r, ms));

async function exportPage({ html, outDir, scale = 2, quality = 92, tmpDir, psd = true, onProgress = () => {} }) {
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
    const total = sections.length * (psd ? 3 : 2) + 1;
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

    // 1-2) 포토샵 파일 (섹션마다 1개, 배경·사진·텍스트 레이어 분리)
    const psds = []; const fontSet = new Set(); let psdFull = null;
    if (psd) {
      const pdir = path.join(outDir, "PSD_포토샵");
      fs.mkdirSync(pdir, { recursive: true });
      const run = js => win.webContents.executeJavaScript(js);
      const parts = [];
      for (let i = 0; i < sections.length; i++) {
        const s = sections[i];
        const r = await sectionPsd({ run, send, sec: { ...s, width: W }, idx: i, scale });
        const f = path.join(pdir, `${safe(s.name)}.psd`);
        fs.writeFileSync(f, r.buffer);
        r.fonts.forEach(x => fontSet.add(x));
        psds.push(f);
        parts.push({ name: s.name, children: r.children, composite: r.composite, width: r.width, height: r.height });
        onProgress(++step / total, `${s.name} 포토샵 파일`);
      }
      // 전체 한 장 (섹션별 폴더로 정리)
      onProgress(step / total, "전체 포토샵 파일 만드는 중");
      await new Promise(r => setTimeout(r, 30));
      const fp = fullPsd(parts); parts.length = 0;
      const ff = path.join(pdir, `00_전체_상세페이지.${fp.psb ? "psb" : "psd"}`);
      fs.writeFileSync(ff, fp.buffer);
      psds.unshift(ff); psdFull = ff;
      fs.writeFileSync(path.join(pdir, "포토샵_사용_안내.txt"), "\ufeff" + psdGuide([...fontSet]).replace(/\r?\n/g, "\r\n"));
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
    return { dir: outDir, full: fulls[0], fulls, files, psds, psdFull, count: sections.length, height: totalH, heightScaled: totalH * scale };
  } finally {
    try { dbg.detach(); } catch {}
    win.destroy();
  }
}

function psdGuide(fonts) {
  const link = f => /pretendard/i.test(f) ? "https://github.com/orioncactus/pretendard/releases"
    : `https://fonts.google.com/specimen/${f.trim().replace(/\s+/g, "+")}`;
  return [
    "[포토샵 파일 사용 안내]",
    "",
    "· 00_전체_상세페이지.psb : 상세페이지 전체가 한 장에 들어 있어요. 섹션마다 폴더로 정리되어 있습니다.",
    "  (높이가 3만px을 넘어 포토샵 대용량 형식 PSB로 저장돼요. 포토샵에서 PSD와 똑같이 열 수 있어요.)",
    "· 나머지 PSD : 섹션마다 1개씩, 가볍게 나눠서 작업할 때 쓰세요.",
    "",
    "레이어는 아래와 같이 나뉘어 있습니다.",
    "  · 텍스트 폴더 : 문장마다 수정 가능한 문자 레이어 (T 아이콘)",
    "  · 사진 폴더   : 사진마다 1개 레이어 → 새 사진을 위에 놓고 '클리핑 마스크'로 바꿔 끼우면 편해요",
    "  · 배경 · 장식 : 배경색, 선, 카드, 아이콘 등",
    "",
    "1) 파일을 열 때 '문자 레이어를 업데이트할까요?' 창이 나오면 반드시 [업데이트]를 눌러 주세요.",
    "   ([아니요]를 누르면 문자 레이어가 깨진 상태로 남습니다.)",
    "2) 아래 폰트를 먼저 설치하면 디자인 그대로 수정할 수 있어요. (모두 상업적 무료 폰트)",
    "   설치하지 않으면 포토샵이 비슷한 폰트로 대체하며, 줄 간격·위치가 조금 달라질 수 있어요.",
    "",
    ...fonts.map(f => `   - ${f} : ${link(f)}`),
    "",
    "3) 저장은 [파일 → 내보내기 → 웹용으로 저장] 또는 JPG로 저장해서 업로드하세요.",
  ].join("\n");
}

const safe = s => String(s).replace(/[\\/:*?"<>|]/g, "_").trim();

module.exports = { exportPage, safe };
