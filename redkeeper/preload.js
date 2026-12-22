// 레드노트 화면 안의 저장 패널이 PC 폴더에 파일을 쓸 수 있게 이어 주는 다리
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('xhsNative', {
  version: '1.5.0',
  getRoot: () => ipcRenderer.invoke('rk:getRoot'),
  chooseRoot: () => ipcRenderer.invoke('rk:chooseRoot'),
  listDir: (folder) => ipcRenderer.invoke('rk:list', folder),
  saveFile: (folder, name, data) => ipcRenderer.invoke('rk:save', folder, name, data),
  saveUrl: (folder, base, isVideo, urls) => ipcRenderer.invoke('rk:saveUrl', folder, base, isVideo, urls),
  openFolder: (folder) => ipcRenderer.invoke('rk:open', folder),
  report: (result) => ipcRenderer.send('rk:report', result),
  runSubs: () => ipcRenderer.invoke('rk:runSubs'),
  openWindow: (url) => ipcRenderer.invoke('rk:openWin', url)
});
