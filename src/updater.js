/* GitHub Releases 기반 자동 업데이트: 확인 → 사용자 동의 후 다운로드 → 재시작 설치 */
const { app } = require("electron");
const { autoUpdater } = require("electron-updater");

function setupUpdater(getWin) {
  const send = (state, extra = {}) => {
    const w = getWin();
    if (w && !w.isDestroyed()) w.webContents.send("update:status", { state, ...extra });
  };

  autoUpdater.autoDownload = false;          // 다운로드는 사용자가 버튼을 눌렀을 때만
  autoUpdater.autoInstallOnAppQuit = true;   // 받아 둔 업데이트는 종료할 때 설치

  autoUpdater.on("checking-for-update", () => send("checking"));
  autoUpdater.on("update-available", info => send("available", { version: info.version, notes: plain(info.releaseNotes) }));
  autoUpdater.on("update-not-available", info => send("none", { version: info.version }));
  autoUpdater.on("download-progress", p => send("progress", { percent: Math.round(p.percent), speed: p.bytesPerSecond }));
  autoUpdater.on("update-downloaded", info => send("downloaded", { version: info.version }));
  autoUpdater.on("error", err => send("error", { message: friendly(err) }));

  return {
    async check() {
      if (!app.isPackaged) { send("dev", { version: app.getVersion() }); return; }
      try { await autoUpdater.checkForUpdates(); } catch (e) { send("error", { message: friendly(e) }); }
    },
    async download() { try { await autoUpdater.downloadUpdate(); } catch (e) { send("error", { message: friendly(e) }); } },
    install() { setImmediate(() => autoUpdater.quitAndInstall(false, true)); },
  };
}

function plain(notes) {
  if (!notes) return "";
  const s = Array.isArray(notes) ? notes.map(n => n.note).join("\n") : String(notes);
  return s.replace(/<[^>]+>/g, "").trim().slice(0, 1200);
}

function friendly(e) {
  const m = String((e && e.message) || e);
  if (/ENOTFOUND|ETIMEDOUT|ECONNRESET|net::/i.test(m)) return "인터넷 연결을 확인해 주세요.";
  if (/404/.test(m)) return "업데이트 정보를 찾지 못했습니다. (아직 배포된 버전이 없을 수 있어요)";
  return m.split("\n")[0].slice(0, 200);
}

module.exports = { setupUpdater };
