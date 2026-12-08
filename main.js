/* AI 상세페이지 스튜디오 — 메인 프로세스 */
const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const { setupUpdater } = require("./src/updater");
const { exportPage, safe } = require("./src/exporter");

let win = null;
const userDir = () => app.getPath("userData");
const settingsFile = () => path.join(userDir(), "settings.json");
const autosaveFile = () => path.join(userDir(), "autosave.json");
const EXT = "dpstudio";

/* ───── 설정 (API 키는 Windows 자격 증명으로 암호화해 저장) ───── */
function readSettings() {
  try { return JSON.parse(fs.readFileSync(settingsFile(), "utf8")); } catch { return {}; }
}
function writeSettings(s) { fs.mkdirSync(userDir(), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2)); }
function getApiKey() {
  const s = readSettings();
  if (s.apiKeyEnc && safeStorage.isEncryptionAvailable()) {
    try { return safeStorage.decryptString(Buffer.from(s.apiKeyEnc, "base64")); } catch { return ""; }
  }
  return s.apiKeyPlain || process.env.ANTHROPIC_API_KEY || "";
}
function defaultOutDir() { return path.join(app.getPath("documents"), "AI 상세페이지"); }

/* ───── 창 ───── */
function createWindow() {
  win = new BrowserWindow({
    width: 1560, height: 960, minWidth: 1180, minHeight: 720,
    backgroundColor: "#0f1013", title: "AI 상세페이지 스튜디오",
    icon: path.join(__dirname, "build", "icon.png"),
    show: false,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  win.once("ready-to-show", () => { win.maximize(); win.show(); });
  // 외부 링크는 기본 브라우저로
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", e => e.preventDefault());
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type === "keyDown" && input.key === "F12") win.webContents.toggleDevTools();
  });
}

const updater = setupUpdater(() => win);

if (!app.requestSingleInstanceLock()) { app.quit(); }
else {
  app.on("second-instance", (_e, argv) => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
    const f = argv.find(a => a.toLowerCase().endsWith("." + EXT));
    if (f) win.webContents.send("project:openFile", loadProject(f));
  });
  app.whenReady().then(() => {
    createWindow();
    setTimeout(() => updater.check(), 4000);
  });
  app.on("window-all-closed", () => app.quit());
}

/* ───── 프로젝트 파일 ───── */
function loadProject(file) {
  const project = JSON.parse(fs.readFileSync(file, "utf8"));
  const base = path.dirname(file);
  // 사진 경로: 절대경로가 없으면 프로젝트 파일 기준 상대경로로 복구
  const missing = [];
  (project.images || []).forEach(im => {
    if (!fs.existsSync(im.path) && im.rel && fs.existsSync(path.join(base, im.rel))) im.path = path.join(base, im.rel);
    if (!fs.existsSync(im.path)) missing.push(path.basename(im.path));
  });
  return { path: file, project, missing };
}

ipcMain.handle("app:info", () => ({ version: app.getVersion(), packaged: app.isPackaged }));

ipcMain.handle("dialog:pickImages", async () => {
  const r = await dialog.showOpenDialog(win, {
    title: "사진 선택", properties: ["openFile", "multiSelections"],
    filters: [{ name: "사진", extensions: ["jpg", "jpeg", "png", "webp", "gif", "bmp"] }],
  });
  return r.canceled ? [] : r.filePaths;
});

ipcMain.handle("project:save", async (_e, { project, filePath, saveAs }) => {
  let f = filePath;
  if (!f || saveAs) {
    const r = await dialog.showSaveDialog(win, {
      title: "프로젝트 저장", defaultPath: path.join(defaultOutDir(), `${safe(project.product?.name || "새 상세페이지")}.${EXT}`),
      filters: [{ name: "AI 상세페이지 프로젝트", extensions: [EXT] }],
    });
    if (r.canceled) return null;
    f = r.filePath;
  }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const base = path.dirname(f);
  const copy = { ...project, images: (project.images || []).map(im => ({ ...im, rel: path.relative(base, im.path) })) };
  fs.writeFileSync(f, JSON.stringify(copy, null, 2), "utf8");
  return f;
});

ipcMain.handle("project:open", async () => {
  const r = await dialog.showOpenDialog(win, { title: "프로젝트 열기", properties: ["openFile"], filters: [{ name: "AI 상세페이지 프로젝트", extensions: [EXT] }] });
  if (r.canceled) return null;
  try { return loadProject(r.filePaths[0]); } catch (e) { throw new Error("프로젝트 파일을 읽지 못했습니다: " + e.message); }
});

ipcMain.handle("project:startup", () => {
  const f = process.argv.find(a => a.toLowerCase().endsWith("." + EXT));
  if (f && fs.existsSync(f)) { try { return loadProject(f); } catch {} }
  try { return { autosave: true, ...JSON.parse(fs.readFileSync(autosaveFile(), "utf8")) }; } catch { return null; }
});
ipcMain.handle("autosave:set", (_e, data) => { fs.mkdirSync(userDir(), { recursive: true }); fs.writeFileSync(autosaveFile(), JSON.stringify(data)); return true; });

/* ───── 설정 ───── */
ipcMain.handle("settings:get", () => {
  const s = readSettings();
  return { hasKey: !!getApiKey(), effort: s.effort || "medium", outDir: s.outDir || defaultOutDir(), scale: s.scale || 2 };
});
ipcMain.handle("settings:set", (_e, patch) => {
  const s = readSettings();
  if ("apiKey" in patch) {
    delete s.apiKeyEnc; delete s.apiKeyPlain;
    const k = String(patch.apiKey || "").trim();
    if (k) {
      if (safeStorage.isEncryptionAvailable()) s.apiKeyEnc = safeStorage.encryptString(k).toString("base64");
      else s.apiKeyPlain = k;
    }
  }
  for (const k of ["effort", "outDir", "scale"]) if (k in patch) s[k] = patch[k];
  writeSettings(s);
  return true;
});
ipcMain.handle("dialog:pickFolder", async () => {
  const r = await dialog.showOpenDialog(win, { title: "저장할 폴더 선택", properties: ["openDirectory", "createDirectory"] });
  return r.canceled ? null : r.filePaths[0];
});

/* ───── AI 문구 생성 ───── */
ipcMain.handle("ai:generate", async (_e, args) => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("NO_KEY");
  const { generateCopy } = require("./src/ai");
  return generateCopy({ apiKey, effort: readSettings().effort, ...args });
});

/* ───── 레퍼런스 → 템플릿 ───── */
ipcMain.handle("ai:reference", async (_e, { files, url, category, product, types, fonts }) => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("NO_KEY");
  const ref = require("./src/reference");
  const say = msg => win && win.webContents.send("ai:progress", msg);
  const tiles = url ? await ref.tilesFromUrl(url, say) : ref.tilesFromFiles(files || []);
  if (!tiles.length) throw new Error("분석할 이미지가 없습니다.");
  say(`AI가 레퍼런스 ${tiles.length}장을 분석하는 중…`);
  const { analyzeReference } = require("./src/ai");
  return analyzeReference({ apiKey, effort: readSettings().effort, tiles, category, product, types, fonts });
});

/* ───── 템플릿 저장소 ───── */
const tplDir = () => path.join(userDir(), "templates");
const TPL_EXT = "dptemplate";
ipcMain.handle("tpl:list", () => {
  fs.mkdirSync(tplDir(), { recursive: true });
  return fs.readdirSync(tplDir()).filter(f => f.endsWith("." + TPL_EXT)).map(f => {
    try { return { ...JSON.parse(fs.readFileSync(path.join(tplDir(), f), "utf8")), file: f }; } catch { return null; }
  }).filter(Boolean).sort((a, b) => (b.created || 0) - (a.created || 0));
});
ipcMain.handle("tpl:save", (_e, tpl) => {
  fs.mkdirSync(tplDir(), { recursive: true });
  const id = tpl.id || ("t" + Date.now().toString(36));
  const data = { ...tpl, id, kind: "dptemplate", version: 1, builtin: false, created: tpl.created || Date.now() };
  delete data.file;
  fs.writeFileSync(path.join(tplDir(), `${id}.${TPL_EXT}`), JSON.stringify(data, null, 2), "utf8");
  return data;
});
ipcMain.handle("tpl:delete", (_e, id) => { const f = path.join(tplDir(), `${path.basename(id)}.${TPL_EXT}`); if (fs.existsSync(f)) fs.unlinkSync(f); return true; });
ipcMain.handle("tpl:import", async () => {
  const r = await dialog.showOpenDialog(win, { title: "템플릿 불러오기", properties: ["openFile", "multiSelections"], filters: [{ name: "상세페이지 템플릿", extensions: [TPL_EXT] }] });
  if (r.canceled) return 0;
  fs.mkdirSync(tplDir(), { recursive: true });
  let n = 0;
  for (const f of r.filePaths) {
    try {
      const t = JSON.parse(fs.readFileSync(f, "utf8"));
      if (t.kind !== "dptemplate" || !Array.isArray(t.sections)) continue;
      const id = "t" + Date.now().toString(36) + n;
      fs.writeFileSync(path.join(tplDir(), `${id}.${TPL_EXT}`), JSON.stringify({ ...t, id, builtin: false, created: Date.now() }, null, 2));
      n++;
    } catch {}
  }
  return n;
});
ipcMain.handle("tpl:export", async (_e, tpl) => {
  const r = await dialog.showSaveDialog(win, { title: "템플릿 파일로 저장", defaultPath: path.join(app.getPath("documents"), `${safe(tpl.name || "템플릿")}.${TPL_EXT}`), filters: [{ name: "상세페이지 템플릿", extensions: [TPL_EXT] }] });
  if (r.canceled) return null;
  const data = { ...tpl, builtin: false }; delete data.file;
  fs.writeFileSync(r.filePath, JSON.stringify(data, null, 2), "utf8");
  return r.filePath;
});

/* ───── 이미지 내보내기 (판매용 세트: 섹션 JPG + 전체 + 텍스트 원고) ───── */
ipcMain.handle("export:run", async (_e, { html, name, scale, quality, text }) => {
  const s = readSettings();
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "_");
  const outDir = path.join(s.outDir || defaultOutDir(), `${safe(name || "상세페이지")}_${stamp}`);
  const r = await exportPage({
    html, outDir, scale: scale || 2, quality: quality || 92, tmpDir: path.join(userDir(), "tmp"),
    onProgress: (p, msg) => win && win.webContents.send("export:progress", { p, msg }),
  });
  if (text) fs.writeFileSync(path.join(outDir, "텍스트_원고.txt"), "﻿" + text.replace(/\n/g, "\r\n"), "utf8");
  return r;
});

ipcMain.handle("shell:openPath", (_e, p) => shell.openPath(p));
ipcMain.handle("shell:openExternal", (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });

/* ───── 업데이트 ───── */
ipcMain.handle("update:check", () => updater.check());
ipcMain.handle("update:download", () => updater.download());
ipcMain.handle("update:install", () => updater.install());
