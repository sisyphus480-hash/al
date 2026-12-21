// 파일 저장 도우미: 저장 폴더 안의 계정별 폴더에만 쓰도록 경로를 검사한다.
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');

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

const TYPE_EXT = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'image/gif': 'gif', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/quicktime': 'mov' };
function sniffExt(h) {
  const s = h.toString('latin1');
  if (h[0] === 0xFF && h[1] === 0xD8) return 'jpg';
  if (s.slice(1, 4) === 'PNG') return 'png';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'webp';
  if (s.startsWith('GIF8')) return 'gif';
  if (s.slice(4, 8) === 'ftyp') { const b = s.slice(8, 12); return /hei|mif1|msf1/.test(b) ? 'heic' : /avi/.test(b) ? 'avif' : /qt/.test(b) ? 'mov' : 'mp4'; }
  return '';
}

// 받은 내용을 메모리에 모으지 않고 디스크로 바로 흘려 씀 (큰 동영상도 가볍게). 다 받은 뒤 확장자를 정해 진짜 이름으로 바꿈
async function saveStream(root, user, base, isVideo, readable, ctype) {
  if (typeof base !== 'string' || !NAME_RE.test(base) || base.startsWith('.')) throw new Error('파일 이름이 올바르지 않아요: ' + base);
  const dir = accountDir(root, user);
  await fs.promises.mkdir(dir, { recursive: true });
  const tmp = path.join(dir, base + '.part');
  if (path.dirname(tmp) !== dir) throw new Error('잘못된 파일 경로');
  try {
    await pipeline(readable, fs.createWriteStream(tmp));
    const st = await fs.promises.stat(tmp);
    const fd = await fs.promises.open(tmp, 'r'); const head = Buffer.alloc(12); await fd.read(head, 0, 12, 0); await fd.close();
    const ext = TYPE_EXT[ctype] || sniffExt(head) || (/text|json|xml|html/.test(ctype || '') ? '' : (isVideo ? 'mp4' : 'jpg'));
    if (!ext || st.size < 512) { await fs.promises.unlink(tmp).catch(() => {}); return null; }
    const name = base + '.' + ext;
    await fs.promises.rename(tmp, path.join(dir, name));
    return { name, size: st.size };
  } catch (e) { await fs.promises.unlink(tmp).catch(() => {}); throw e; }
}

function loadSettings(file, defaults) {
  try { return Object.assign({}, defaults, JSON.parse(fs.readFileSync(file, 'utf8'))); }
  catch (e) { return Object.assign({}, defaults); }
}
function saveSettings(file, s) {
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(s, null, 2)); } catch (e) {}
}

module.exports = { accountDir, listDir, saveFile, saveStream, loadSettings, saveSettings };
