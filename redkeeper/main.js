// RedKeeper: 레드노트(샤오홍슈) 노트의 사진·동영상을 계정별 폴더에 저장하는 개인용 데스크톱 앱
const { app, BrowserWindow, Menu, ipcMain, dialog, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const store = require('./store');

// 창이 가려지거나 최소화돼도 화면 동작(스크롤로 불러오기)이 멈추지 않게
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

const HOME = 'https://www.rednote.com/explore';
const SRC = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf8');
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');
const DEFAULTS = () => ({ root: path.join(app.getPath('pictures'), 'RedKeeper') });

let win = null;
let settings = null;
const baseTitle = 'RedKeeper';

const hostOf = (u) => { try { return new URL(u).hostname; } catch (e) { return ''; } };
const isRN = (u) => /(^|\.)(rednote\.com|xiaohongshu\.com)$/.test(hostOf(u));
// 로그인(구글·애플)과 레드노트 보안 확인에 쓰는 주소는 앱 안에서 열기
const isAuth = (u) => /(^|\.)(accounts\.google\.com|google\.com|gstatic\.com|appleid\.apple\.com|apple\.com|rednotecdn\.com|xhscdn\.com)$/.test(hostOf(u));
const save = () => store.saveSettings(SETTINGS_FILE(), settings);

function fromRN(e) { return e.senderFrame && isRN(e.senderFrame.url); }

function registerIpc() {
  ipcMain.handle('rk:getRoot', (e) => { if (!fromRN(e)) throw new Error('denied'); return settings.root; });
  ipcMain.handle('rk:chooseRoot', async (e) => { if (!fromRN(e)) throw new Error('denied'); return chooseRoot(); });
  ipcMain.handle('rk:list', (e, folder) => { if (!fromRN(e)) throw new Error('denied'); return store.listDir(settings.root, folder); });
  ipcMain.handle('rk:save', (e, folder, name, data) => { if (!fromRN(e)) throw new Error('denied'); return store.saveFile(settings.root, folder, name, data); });
  ipcMain.handle('rk:open', async (e, folder) => {
    if (!fromRN(e)) throw new Error('denied');
    const dir = store.accountDir(settings.root, folder);
    await fs.promises.mkdir(dir, { recursive: true });
    return shell.openPath(dir);
  });
  ipcMain.on('rk:report', (e, r) => {
    if (!fromRN(e) || !win) return;
    win.setTitle(baseTitle + ' — 마지막 저장: 파일 ' + (r && r.files || 0) + '개 (' + new Date().toLocaleTimeString() + ')');
  });
}

async function chooseRoot() {
  const r = await dialog.showOpenDialog(win, { title: '사진을 저장할 폴더 고르기', defaultPath: settings.root, properties: ['openDirectory', 'createDirectory'] });
  if (!r.canceled && r.filePaths[0]) { settings.root = r.filePaths[0]; save(); buildMenu(); }
  return settings.root;
}

// 저장 패널 열기 (웹에서 북마클릿을 누른 것과 같음)
async function openPanel() {
  if (!win) return;
  if (!isRN(win.webContents.getURL())) await win.loadURL(HOME);
  await win.webContents.executeJavaScript(SRC + ';0', true).catch(() => {});
}

function buildMenu() {
  const tpl = [
    { label: '저장', submenu: [
      { label: '저장 패널 열기', accelerator: 'CmdOrCtrl+S', click: openPanel },
      { type: 'separator' },
      { label: '저장 폴더 열기', click: async () => { await fs.promises.mkdir(settings.root, { recursive: true }); shell.openPath(settings.root); } },
      { label: '저장 폴더 바꾸기…', click: chooseRoot },
      { label: '지금 폴더: ' + settings.root, enabled: false },
      { type: 'separator' },
      { role: 'quit', label: '끝내기' }
    ]},
    { label: '이동', submenu: [
      { label: '레드노트 홈', click: () => win.loadURL(HOME) },
      { label: '주소로 이동…', accelerator: 'CmdOrCtrl+L', click: askUrl },
      { label: '뒤로', accelerator: 'Alt+Left', click: () => { if (win.webContents.navigationHistory.canGoBack()) win.webContents.navigationHistory.goBack(); } },
      { label: '앞으로', accelerator: 'Alt+Right', click: () => { if (win.webContents.navigationHistory.canGoForward()) win.webContents.navigationHistory.goForward(); } },
      { label: '새로고침', accelerator: 'F5', click: () => win.webContents.reload() }
    ]},
    { label: '편집', submenu: [ { role: 'undo', label: '실행 취소' }, { role: 'cut', label: '잘라내기' }, { role: 'copy', label: '복사' }, { role: 'paste', label: '붙여넣기' }, { role: 'selectAll', label: '모두 선택' } ] },
    { label: '도움말', submenu: [
      { label: '개발자 도구 (오류 확인용)', accelerator: 'F12', click: () => win.webContents.toggleDevTools() },
      { label: 'RedKeeper ' + app.getVersion(), enabled: false }
    ]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

// 주소 붙여 넣기: 레드노트 화면 위에 작은 입력 칸을 띄워 이동 (Electron은 prompt()가 없어서 직접 그림)
function askUrl() {
  if (!win) return;
  const js = `(()=>{const o=document.getElementById('__rk_url');if(o){o.remove();}
const b=document.createElement('div');b.id='__rk_url';b.style.cssText='position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#fff;color:#1a1414;padding:12px;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.35);display:flex;gap:8px;width:min(640px,90vw);font:14px system-ui,sans-serif;';
const i=document.createElement('input');i.placeholder='노트·프로필 주소 붙여 넣기 (xhslink.com 짧은 주소도 돼요) 후 Enter';i.style.cssText='flex:1;min-height:40px;border:1px solid #ccc;border-radius:8px;padding:0 10px;font:15px system-ui,sans-serif;color:#1a1414;background:#fff;';
const go=()=>{const m=i.value.match(/https?:\\/\\/[^\\s]+/);if(m){location.href=m[0];}};
i.onkeydown=e=>{if(e.key==='Enter'){go();}if(e.key==='Escape'){b.remove();}};
const x=document.createElement('button');x.textContent='이동';x.style.cssText='border:0;border-radius:8px;background:#ff2442;color:#fff;font:600 14px system-ui,sans-serif;padding:0 16px;cursor:pointer;';x.onclick=go;
b.append(i,x);document.body.append(b);i.focus();})()`;
  win.webContents.executeJavaScript(js, true).catch(() => {});
}

function webPrefs() {
  return { partition: 'persist:rednote', preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false };
}

function guard(wc) {
  wc.setWindowOpenHandler(({ url }) => {
    // 레드노트 안의 새 창(보안 확인, 원본 열기)과 로그인 창은 앱 안의 새 창으로
    if (isRN(url) || isAuth(url) || /(^|\.)xhslink\.com$/.test(hostOf(url))) return { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 800, autoHideMenuBar: true, webPreferences: webPrefs() } };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (e, url) => {
    if (isRN(url) || isAuth(url) || /(^|\.)xhslink\.com$/.test(hostOf(url))) return;
    e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url);
  });
  wc.on('did-create-window', (child) => guard(child.webContents));
}

function createWindow() {
  const ses = session.fromPartition('persist:rednote');
  // 일반 크롬과 같은 브라우저 정보로 접속 (Electron 표시는 빼기)
  ses.setUserAgent(ses.getUserAgent().replace(/\s(Electron|RedKeeper|redkeeper)\/\S+/g, ''));
  ses.on('will-download', (e, item) => {
    const dir = path.join(settings.root, '_개별저장');
    fs.mkdirSync(dir, { recursive: true });
    item.setSavePath(path.join(dir, item.getFilename()));
  });
  win = new BrowserWindow({ width: 1280, height: 900, title: baseTitle, webPreferences: webPrefs() });
  win.on('page-title-updated', (e) => e.preventDefault());
  guard(win.webContents);
  win.loadURL(HOME);
  win.on('closed', () => { win = null; });
}

app.setAppUserModelId('local.redkeeper.app');
app.whenReady().then(() => {
  settings = store.loadSettings(SETTINGS_FILE(), DEFAULTS());
  registerIpc();
  buildMenu();
  createWindow();
});

app.on('window-all-closed', () => app.quit());
