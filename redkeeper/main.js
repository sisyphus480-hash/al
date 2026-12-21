// RedKeeper: 레드노트(샤오홍슈) 노트의 사진·동영상을 계정별 폴더에 저장하는 개인용 데스크톱 앱
const { app, BrowserWindow, Menu, ipcMain, dialog, shell, session, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const store = require('./store');
const { Readable } = require('stream');

// 창이 가려지거나 최소화돼도 화면 동작(스크롤로 불러오기)이 멈추지 않게
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

const HOME = 'https://www.rednote.com/explore';
const SRC = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf8');
const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');
const DEFAULTS = () => ({ root: path.join(app.getPath('pictures'), 'RedKeeper'), autoHours: 0, lastAuto: 0, autoOnStart: false });
const MIN_GAP = 60 * 60 * 1000;   // 켤 때·로그인할 때 자동 받기는 마지막 확인 뒤 1시간이 지나야 다시 돌기

let win = null;
let settings = null;
const baseTitle = 'RedKeeper';
let autoRunning = false;
let autoStop = false;
let lastReport = null;
let loggedIn = false;
let startTimer = null;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const setStatus = (s) => { if (win && !win.isDestroyed()) win.setTitle(s ? baseTitle + ' — ' + s : baseTitle); };

const hostOf = (u) => { try { return new URL(u).hostname; } catch (e) { return ''; } };
const isRN = (u) => /(^|\.)(rednote\.com|xiaohongshu\.com)$/.test(hostOf(u));
// 로그인(구글·애플)과 레드노트 보안 확인에 쓰는 주소는 앱 안에서 열기
// 사진·동영상 파일 서버 (계정과 상관없는 CDN)
const MEDIA_HOST = /(^|\.)(rednotecdn\.com|xhscdn\.com)$|^ci\.xiaohongshu\.com$/;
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
    lastReport = Object.assign({ at: Date.now() }, r);
    if (!autoRunning) setStatus('마지막 저장: 파일 ' + (r && r.files || 0) + '개 (' + new Date().toLocaleTimeString() + ')');
  });
  ipcMain.handle('rk:saveUrl', async (e, folder, base, isVideo, urls) => {
    if (!fromRN(e)) throw new Error('denied');
    const ses = session.fromPartition('persist:rednote');
    for (const u of (Array.isArray(urls) ? urls.slice(0, 8) : [])) {
      let url; try { url = new URL(u); } catch (er) { continue; }
      if (url.protocol !== 'https:' || !MEDIA_HOST.test(url.hostname)) continue;
      try {
        const r = await ses.fetch(url.href, { headers: { Referer: 'https://www.rednote.com/' } });
        if (!r.ok || !r.body) continue;
        const out = await store.saveStream(settings.root, folder, base, !!isVideo, Readable.fromWeb(r.body), (r.headers.get('content-type') || '').split(';')[0].trim());
        if (out) return out;
      } catch (er) {}
    }
    return null;   // 못 받으면 화면 쪽에서 예전 방식으로 다시 시도
  });
  ipcMain.handle('rk:openWin', (e, url) => {
    if (!fromRN(e) || typeof url !== 'string' || !(isRN(url) || isAuth(url))) return false;
    const w = new BrowserWindow(Object.assign({ title: 'RedKeeper — 보안 확인' }, childOpts()));
    guard(w.webContents); w.loadURL(url); return true;
  });
  ipcMain.handle('rk:runSubs', (e) => { if (!fromRN(e)) throw new Error('denied'); runSubscriptions(true); return true; });
}

async function chooseRoot() {
  const r = await dialog.showOpenDialog(win, { title: '사진을 저장할 폴더 고르기', defaultPath: settings.root, properties: ['openDirectory', 'createDirectory'] });
  if (!r.canceled && r.filePaths[0]) { settings.root = r.filePaths[0]; save(); buildMenu(); }
  return settings.root;
}

// 저장 패널 열기 (웹에서 북마클릿을 누른 것과 같음)
async function openPanel() {
  if (!win) return;
  // 지금 보고 있는 창(보안 확인 창 등 앱 안의 다른 창 포함)에 패널을 띄움
  const fw = BrowserWindow.getFocusedWindow();
  const target = fw && !fw.isDestroyed() && isRN(fw.webContents.getURL()) ? fw : win;
  if (!isRN(target.webContents.getURL())) await target.loadURL(HOME);
  await target.webContents.executeJavaScript(SRC + ';0', true).catch(() => {});
}

// 앱 안의 따로 뜨는 창 (보안 확인, 원본 보기, 로그인)
function childOpts() { return { width: 900, height: 800, autoHideMenuBar: true, webPreferences: webPrefs() }; }

function notify(body) {
  try { if (Notification.isSupported()) new Notification({ title: 'RedKeeper', body }).show(); } catch (e) {}
}

// 레드노트 화면이 로그인 상태인지 (페이지 데이터의 user.loggedIn)
const LOGIN_JS = "(()=>{try{const r=x=>x&&typeof x==='object'&&('_rawValue' in x)?x._rawValue:x;const u=r(window.__INITIAL_STATE__.user);return r(u.loggedIn)===true;}catch(e){return false;}})()";
async function checkLogin() {
  if (!win || !isRN(win.webContents.getURL())) return loggedIn;
  try { return await win.webContents.executeJavaScript(LOGIN_JS, true); } catch (e) { return loggedIn; }
}

// 켤 때·로그인할 때 자동 받기: 로그인돼 있고, 마지막 확인 뒤 1시간이 지났을 때만
function maybeAutoStart(why) {
  if (!settings.autoOnStart || autoRunning || startTimer) return;
  if (Date.now() - (settings.lastAuto || 0) < MIN_GAP) return;
  setStatus((why === 'login' ? '로그인 확인됨' : '시작') + ' · 20초 뒤 구독 계정 확인');
  startTimer = setTimeout(() => { startTimer = null; runSubscriptions(false); }, 20000);
}

const STOP_JS = "(()=>{const b=[...document.querySelectorAll('#__xhssave button')].find(x=>/^중지/.test(x.textContent));if(b){b.click();}})()";

// 구독한 계정을 하나씩 열어서 새 노트만 받기
async function runSubscriptions(manual) {
  if (autoRunning) { if (manual) dialog.showMessageBox(win, { message: '이미 구독 확인이 진행 중이에요.' }); return; }
  if (!win) return;
  autoRunning = true; autoStop = false; buildMenu();
  const summary = []; let total = 0;
  try {
    if (!isRN(win.webContents.getURL())) await win.loadURL(HOME);
    const subs = await win.webContents.executeJavaScript("(()=>{try{return JSON.parse(localStorage.getItem('__rk_subs')||'[]')}catch(e){return []}})()");
    if (!subs.length) {
      if (manual) dialog.showMessageBox(win, { message: '구독한 계정이 없어요.', detail: '계정 프로필에서 저장 패널(Ctrl+S)을 열고 "이 계정 구독하기"를 눌러 주세요.' });
      return;
    }
    if (!(await checkLogin())) {
      summary.push('레드노트에 로그인되어 있지 않아요. 로그인한 뒤 다시 해 주세요.');
      return;
    }
    for (let i = 0; i < subs.length && !autoStop; i++) {
      const s = subs[i]; const name = s.nick || s.uid;
      if (!/^[0-9a-f]{24}$/.test(s.uid)) continue;
      setStatus('구독 확인 중 ' + name + ' (' + (i + 1) + '/' + subs.length + ')');
      await win.loadURL('https://www.rednote.com/user/profile/' + s.uid);
      await sleep(rand(2000, 3500));
      if (autoStop) break;
      lastReport = null;
      await win.webContents.executeJavaScript('window.__RK_AUTO=' + JSON.stringify({ uid: s.uid }) + ';' + SRC + ';0', true);
      const t0 = Date.now();
      while (!autoStop && !(lastReport && lastReport.uid === s.uid) && Date.now() - t0 < 90 * 60 * 1000) await sleep(2000);
      if (autoStop && !(lastReport && lastReport.uid === s.uid)) {
        await win.webContents.executeJavaScript(STOP_JS, true).catch(() => {});
        const t1 = Date.now();
        while (!(lastReport && lastReport.uid === s.uid) && Date.now() - t1 < 60000) await sleep(1000);
      }
      const r = lastReport && lastReport.uid === s.uid ? lastReport : { error: '시간 초과' };
      total += r.files || 0;
      summary.push(name + ': ' + (r.error ? '오류 (' + r.error + ')' : '새 파일 ' + (r.files || 0) + '개' + (r.fail ? ' · 실패 ' + r.fail : '')));
      if (r.captcha) { summary.push('보안 확인(캡차)이 떠서 멈췄어요. 앱 화면에서 확인을 풀고 "구독 계정 새 노트 지금 받기"를 다시 눌러 주세요.'); break; }
      if (i < subs.length - 1 && !autoStop) {
        const w = Math.round(r.req ? rand(30, 90) : rand(8, 15));   // 노트 정보를 요청한 계정 뒤에는 30~90초, 새 노트가 없어 요청이 없던 계정 뒤에는 8~15초
        for (let k = w; k > 0 && !autoStop; k--) { setStatus('다음 구독 계정까지 ' + k + '초'); await sleep(1000); }
      }
    }
    if (autoStop) summary.push('구독 확인을 멈췄어요.');
  } catch (e) {
    summary.push('오류: ' + e.message);
  } finally {
    autoRunning = false; settings.lastAuto = Date.now(); save(); buildMenu();
    setStatus(summary.length ? '마지막 구독 확인 ' + new Date().toLocaleTimeString() + ' · 새 파일 ' + total + '개' : '');
    if (manual && summary.length) dialog.showMessageBox(win, { message: '구독 확인 결과', detail: summary.join('\n') });
    else if (!manual && summary.length) notify(summary.slice(0, 4).join('\n'));
  }
}

function setAuto(h) { settings.autoHours = h; if (h) settings.lastAuto = Date.now(); save(); buildMenu(); }

function buildMenu() {
  const tpl = [
    { label: '저장', submenu: [
      { label: '저장 패널 열기', accelerator: 'CmdOrCtrl+S', click: openPanel },
      { type: 'separator' },
      { label: '구독 계정 새 노트 지금 받기', enabled: !autoRunning, click: () => runSubscriptions(true) },
      { label: '구독 확인 멈추기', enabled: autoRunning, click: () => { autoStop = true; } },
      { label: '켤 때·로그인할 때 자동 받기', type: 'checkbox', checked: !!settings.autoOnStart, click: (mi) => { settings.autoOnStart = mi.checked; save(); if (mi.checked) checkLogin().then(v => { if (v) maybeAutoStart('start'); }); } },
      { label: '자동 구독 확인 간격', submenu: [0, 3, 6, 12, 24].map(h => ({ label: h ? h + '시간마다' : '끄기', type: 'radio', checked: settings.autoHours === h, click: () => setAuto(h) })) },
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
    // 레드노트 페이지(프로필·노트)는 새 창 없이 같은 창에서 열기 (PostKeeper와 같음)
    if (/^(www\.)?(rednote|xiaohongshu)\.com$|(^|\.)xhslink\.com$/.test(hostOf(url))) { wc.loadURL(url); return { action: 'deny' }; }
    // 로그인 창과 원본 사진·동영상은 앱 안의 새 창으로
    if (isAuth(url) || isRN(url)) return { action: 'allow', overrideBrowserWindowOptions: childOpts() };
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
  // 로그인 감지: 페이지를 불러올 때마다 로그인 상태를 보고, 새로 로그인했으면 자동 받기 검토
  let first = true;
  win.webContents.on('did-finish-load', async () => {
    if (autoRunning) return;
    const v = await checkLogin();
    if (v && (first || !loggedIn)) maybeAutoStart(first ? 'start' : 'login');
    loggedIn = v; first = false;
  });
  win.loadURL(HOME);
  win.on('closed', () => { win = null; if (startTimer) { clearTimeout(startTimer); startTimer = null; } });
}

app.setAppUserModelId('local.redkeeper.app');
app.whenReady().then(() => {
  settings = store.loadSettings(SETTINGS_FILE(), DEFAULTS());
  registerIpc();
  buildMenu();
  createWindow();
  // 5분마다 자동 구독 확인 시간이 됐는지 보기
  setInterval(() => {
    if (!win || autoRunning || !settings.autoHours) return;
    if (Date.now() - (settings.lastAuto || 0) >= settings.autoHours * 3600 * 1000) runSubscriptions(false);
  }, 5 * 60 * 1000);
});

app.on('window-all-closed', () => app.quit());
