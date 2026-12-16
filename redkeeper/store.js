// 파일 저장 도우미: 저장 폴더 안의 계정별 폴더에만 쓰도록 경로를 검사한다.
const fs = require('fs');
const path = require('path');

const USER_RE = /^[^\\/:*?"<>|\x00-\x1f]{1,80}$/;
const NAME_RE = /^[^\\/:*?"<>|\x00-\x1f]{1,180}$/;

function accountDir(root, user) {
  if (typeof user !== 'string' || !USER_RE.test(user) || /^\.+$/.test(user) || /[. ]$/.test(user)) {
    throw new Error('폴더 이름이 올바르지 않아요: ' + user);
  }
  const dir = path.resolve(root, user);
  if (path.dirname(dir) !== path.resolve(root)) throw new Error('저장 폴더 밖으로는 쓸 수 없어요');
  return dir;
}

async function listDir(root, user) {
  const dir = accountDir(root, user);
  try {
    const ents = await fs.promises.readdir(dir, { withFileTypes: true });
    return ents.filter(e => e.isFile()).map(e => e.name);
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

async function saveFile(root, user, name, data) {
  if (typeof name !== 'string' || !NAME_RE.test(name) || name.startsWith('.')) {
    throw new Error('파일 이름이 올바르지 않아요: ' + name);
  }
  const dir = accountDir(root, user);
  await fs.promises.mkdir(dir, { recursive: true });
  const file = path.join(dir, name);
  if (path.dirname(file) !== dir) throw new Error('잘못된 파일 경로');
  const buf = Buffer.from(data instanceof ArrayBuffer ? new Uint8Array(data) : data);
  const tmp = file + '.part';
  await fs.promises.writeFile(tmp, buf);
  await fs.promises.rename(tmp, file);   // 다 쓴 뒤에만 진짜 이름으로 바꿔서, 중간에 꺼져도 반쪽 파일이 남지 않게
  return buf.length;
}

function loadSettings(file, defaults) {
  try { return Object.assign({}, defaults, JSON.parse(fs.readFileSync(file, 'utf8'))); }
  catch (e) { return Object.assign({}, defaults); }
}
function saveSettings(file, s) {
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(s, null, 2)); } catch (e) {}
}

module.exports = { accountDir, listDir, saveFile, loadSettings, saveSettings };
