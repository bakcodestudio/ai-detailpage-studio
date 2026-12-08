const { contextBridge, ipcRenderer, webUtils } = require("electron");

const inv = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
const on = (ch) => (cb) => { const f = (_e, d) => cb(d); ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };

contextBridge.exposeInMainWorld("studio", {
  info: () => inv("app:info"),
  pickImages: () => inv("dialog:pickImages"),
  pickFolder: () => inv("dialog:pickFolder"),
  pathForFile: (file) => webUtils.getPathForFile(file),
  saveProject: (args) => inv("project:save", args),
  openProject: () => inv("project:open"),
  startup: () => inv("project:startup"),
  autosave: (data) => inv("autosave:set", data),
  getSettings: () => inv("settings:get"),
  setSettings: (patch) => inv("settings:set", patch),
  generate: (args) => inv("ai:generate", args),
  exportImages: (args) => inv("export:run", args),
  analyzeReference: (args) => inv("ai:reference", args),
  onAiProgress: on("ai:progress"),
  listTemplates: () => inv("tpl:list"),
  saveTemplate: (t) => inv("tpl:save", t),
  deleteTemplate: (id) => inv("tpl:delete", id),
  importTemplates: () => inv("tpl:import"),
  exportTemplate: (t) => inv("tpl:export", t),
  openPath: (p) => inv("shell:openPath", p),
  openExternal: (u) => inv("shell:openExternal", u),
  checkUpdate: () => inv("update:check"),
  downloadUpdate: () => inv("update:download"),
  installUpdate: () => inv("update:install"),
  onUpdate: on("update:status"),
  onExportProgress: on("export:progress"),
  onOpenFile: on("project:openFile"),
});
