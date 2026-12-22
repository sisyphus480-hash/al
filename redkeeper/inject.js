(async()=>{
if(!/(^|\.)(xiaohongshu|rednote)\.com$/.test(location.hostname)){alert('레드노트(rednote.com 또는 xiaohongshu.com) 노트나 프로필 화면에서 눌러 주세요.');return;}
const P='__xhssave',V=window.xhsNative?'앱 1.5.0':'v7';
const old=document.getElementById(P);if(old){old.remove();}
const el=(t,s,x)=>{const e=document.createElement(t);if(s){e.style.cssText=s;}if(x!=null){e.textContent=x;}return e;};
const box=el('div','position:fixed;top:16px;right:16px;z-index:2147483647;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#1a1414;border-radius:16px;box-shadow:0 14px 44px rgba(0,0,0,.35);font:14px/1.45 -apple-system,system-ui,sans-serif;padding:14px;text-align:left;');
box.id=P;
let stop=false,aborted=false;
const head=el('div','display:flex;align-items:center;gap:8px;margin-bottom:10px;');
const title=el('strong','flex:1;font-size:15px;','찾는 중…');
const close=el('button','border:0;background:#eee;color:#1a1414;border-radius:8px;width:34px;height:34px;font-size:20px;cursor:pointer;','×');
close.onclick=()=>{stop=true;aborted=true;box.remove();};
head.append(title,el('span','font-size:11px;color:#999;',V),close);box.append(head);document.body.append(box);
document.addEventListener('keydown',function k(e){if(e.key==='Escape'){stop=true;aborted=true;box.remove();document.removeEventListener('keydown',k);}});
const msg=t=>{const p=el('p','margin:6px 0;color:#5e5656;font-size:13px;',t);box.append(p);return p;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const rnd=(a,b)=>a+Math.random()*(b-a);
const dl=(blob,name)=>{const u=URL.createObjectURL(blob);const a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),120000);};
const bs='display:block;width:100%;margin-top:6px;min-height:36px;border:0;border-radius:8px;background:#ff2442;color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer;';
const pad=n=>String(n).padStart(2,'0');
const ymd=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
const tms=t=>!t?Date.now():t<1e12?t*1000:t;
const safeName=s=>String(s||'').trim().replace(/[\\/:*?"<>|\r\n\t]+/g,'_').replace(/\s+/g,'_').slice(0,40);
const errs=[];
const NAT=window.xhsNative||null;
const folderOf=(nk,id)=>(safeName(nk)||'rednote')+(id?'_'+String(id).slice(-6):'');
const lk2='border:0;background:none;color:#ff2442;font:600 12px system-ui,sans-serif;cursor:pointer;padding:2px 4px;text-decoration:underline;';
const folderLine=(folder)=>{const fl=el('div','margin:4px 0 8px;font-size:12px;color:#5e5656;line-height:1.5;');const tx=el('span',null,'');
const sync=async()=>{let rt='';try{rt=await NAT.getRoot();}catch(e){}tx.textContent='저장 폴더: '+rt+'\\'+folder+' ';};sync();
const c1=el('button',lk2,'폴더 바꾸기');c1.onclick=async()=>{try{await NAT.chooseRoot();}catch(e){}sync();};
const c2=el('button',lk2,'폴더 열기');c2.onclick=()=>{try{NAT.openFolder(folder);}catch(e){}};fl.append(tx,c1,c2);return fl;};

/* ZIP (무압축) 만들기 */
const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++){c=c&1?0xEDB88320^(c>>>1):c>>>1;}T[n]=c>>>0;}
const crc=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++){c=T[(c^u[i])&255]^(c>>>8);}return (c^0xFFFFFFFF)>>>0;};
const zip=()=>{const parts=[],cd=[];let off=0,n=0;
return{size:()=>off,count:()=>n,
add(name,data,date){const nm=new TextEncoder().encode(name);const c=crc(data);
const t=(date.getHours()<<11)|(date.getMinutes()<<5)|(date.getSeconds()>>1);
const d=((Math.max(date.getFullYear(),1980)-1980)<<9)|((date.getMonth()+1)<<5)|date.getDate();
const h=new DataView(new ArrayBuffer(30));
h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,t,true);h.setUint16(12,d,true);
h.setUint32(14,c,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);
const e=new DataView(new ArrayBuffer(46));
e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x0800,true);e.setUint16(12,t,true);e.setUint16(14,d,true);
e.setUint32(16,c,true);e.setUint32(20,data.length,true);e.setUint32(24,data.length,true);e.setUint16(28,nm.length,true);e.setUint32(42,off,true);
parts.push(h,nm,data);cd.push(e,nm);off+=30+nm.length+data.length;n++;},
blob(){let cs=0;for(const x of cd){cs+=x.byteLength;}
const z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,n,true);z.setUint16(10,n,true);z.setUint32(12,cs,true);z.setUint32(16,off,true);
return new Blob([...parts,...cd,z],{type:'application/zip'});}};};

/* 페이지 데이터 읽기 (Vue ref 풀기) */
const raw=x=>{for(let i=0;i<5&&x&&typeof x==='object';i++){if(x.__v_isRef||('_rawValue' in x&&'_value' in x)){x=x._rawValue!==undefined?x._rawValue:x._value;}else{break;}}return x;};
const ST=()=>{try{return window.__INITIAL_STATE__;}catch(e){return null;}};
const walk=(o,f,d,vs)=>{o=raw(o);if(!o||typeof o!=='object'||d>16||vs.has(o)){return;}vs.add(o);
if(Array.isArray(o)){for(const x of o){walk(x,f,d+1,vs);}return;}
if(f(o)){return;}
for(const k of Object.keys(o)){if(k[0]==='_'||k==='dep'){continue;}walk(o[k],f,d+1,vs);}};
const htmlState=t=>{const i=t.indexOf('window.__INITIAL_STATE__');if(i<0){return null;}
let s=t.slice(t.indexOf('=',i)+1);const j=s.indexOf('<\/script>');if(j>=0){s=s.slice(0,j);}
s=s.trim().replace(/;\s*$/,'').replace(/([:\[,])\s*undefined(?=\s*[,}\]])/g,'$1null').replace(/new (?:Set|Map)\((\[[^\]]*\])?\)/g,(m,a)=>a||'[]');
try{return JSON.parse(s);}catch(e){return null;}};
const isNote=o=>typeof (o.noteId||o.note_id)==='string'&&(o.imageList||o.image_list||o.video)&&('type' in o);
const findNote=(st,id,deep)=>{let got=null;
try{const m=raw(raw(raw(st).note).noteDetailMap);const x=m&&raw(m[id]);const nn=x&&raw(x.note);if(nn&&(nn.noteId===id||nn.note_id===id)){got=nn;}}catch(e){}
if(!got&&deep&&st){walk(st,o=>{if(got){return true;}if(isNote(o)&&(o.noteId||o.note_id)===id){got=o;return true;}return false;},0,new WeakSet());}
return got;};

/* 원본 주소 만들기 */
const fix=u=>!u?'':u.startsWith('//')?'https:'+u:u.replace(/^http:/,'https:');
const tokenOf=u=>{try{let p=new URL(fix(u)).pathname.replace(/^\/+/,'').split('!')[0];if(/^\d{12}\/[0-9a-f]+\//.test(p)){p=p.split('/').slice(2).join('/');}return p;}catch(e){return '';}};
const vidUrls=v=>{v=raw(v)||{};const out=[];const st=raw(raw(v.media||{}).stream||v.stream)||{};const all=[];
for(const k of Object.keys(st)){const arr=raw(st[k]);if(!Array.isArray(arr)){continue;}for(const s of arr){const x=raw(s);if(x&&(x.masterUrl||x.master_url)){all.push([x,/264/.test(k)?1:0]);}}}
const px=x=>(x.width||0)*(x.height||0),br=x=>x.avgBitrate||x.videoBitrate||0;
all.sort((a,b)=>(px(b[0])-px(a[0]))||(br(b[0])-br(a[0]))||(b[1]-a[1]));
const cs=raw(v.consumer)||{};const key=cs.originVideoKey||cs.origin_video_key;
if(key){for(const [s] of all){try{out.push('https://'+new URL(fix(s.masterUrl||s.master_url)).host+'/'+key);}catch(e){}}
out.push('https://sns-video-hw.xhscdn.com/'+key,'https://sns-video-bd.xhscdn.com/'+key);}
for(const [s] of all){out.push(fix(s.masterUrl||s.master_url));for(const b of (raw(s.backupUrls||s.backup_urls)||[])){out.push(fix(b));}}
return [...new Set(out.filter(Boolean))];};
const infoUrl=(x,sc)=>{const info=(raw(x.infoList||x.info_list)||[]).map(raw);return ((info.find(i=>(i.imageScene||i.image_scene)===sc)||{}).url)||'';};
const media=n=>{n=raw(n)||{};const out=[];const imgs=(raw(n.imageList||n.image_list)||[]).map(raw);
const thumb=x=>fix(infoUrl(x,'WB_PRV')||x.urlPre||x.url_pre||x.urlDefault||x.url_default||x.url||'');
if(n.type==='video'){const u=vidUrls(n.video);if(u.length){out.push({v:1,urls:u,th:imgs[0]?thumb(imgs[0]):''});return out;}}
for(const x of imgs){const dft=fix(infoUrl(x,'WB_DFT')||x.urlDefault||x.url_default||x.url||'');
const th=thumb(x)||dft;const t=tokenOf(dft||th)||x.fileId||x.file_id||'';const urls=[];
if(t){urls.push('https://ci.xiaohongshu.com/'+t,'https://ci.xiaohongshu.com/'+t+'?imageView2/format/jpg');}
if(dft){urls.push(dft);}
if(urls.length){out.push({v:0,urls:[...new Set(urls)],th:th});}
if(x.livePhoto||x.live_photo){const s=vidUrls({stream:x.stream});if(s.length){out.push({v:1,live:1,urls:s,th:th});}}}
return out;};
const extOf=(b,v)=>{const t=(b.type||'').split(';')[0];return {'image/jpeg':'jpg','image/jpg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif','image/gif':'gif','image/avif':'avif','video/mp4':'mp4','video/quicktime':'mov'}[t]||(v?'mp4':'jpg');};
const sniff=async b=>{if(/^(image|video)\//.test(b.type)){return b;}const h=new Uint8Array(await b.slice(0,12).arrayBuffer());const s=String.fromCharCode(...h);let t='';
if(h[0]===0xFF&&h[1]===0xD8){t='image/jpeg';}else if(s.slice(1,4)==='PNG'){t='image/png';}else if(s.startsWith('RIFF')&&s.slice(8,12)==='WEBP'){t='image/webp';}else if(s.startsWith('GIF8')){t='image/gif';}
else if(s.slice(4,8)==='ftyp'){const br=s.slice(8,12);t=/hei|mif1|msf1/.test(br)?'image/heic':/avi/.test(br)?'image/avif':/qt/.test(br)?'video/quicktime':'video/mp4';}
return t?new Blob([b],{type:t}):b;};
const getBlob=async urls=>{for(const u of urls){if(stop){return null;}try{const r=await fetch(u,{credentials:'omit'});if(!r.ok){continue;}const b=await r.blob();if(b.size<512||/text|json|xml/.test(b.type)){continue;}return await sniff(b);}catch(e){}}return null;};
const txtOf=(n,id)=>{const tags=(raw(n.tagList||n.tag_list)||[]).map(t=>'#'+((raw(t)||{}).name||'')).join(' ');const u=raw(n.user||{})||{};
return [(n.title||'').trim(),'',(n.desc||'').trim(),'',tags,'',(u.nickname||'')+' · '+ymd(tms(n.time)),location.origin+'/discovery/item/'+id].join('\n').replace(/\n{3,}/g,'\n\n');};

const clear=()=>{while(box.lastChild!==head){box.lastChild.remove();}};
/* 구독 목록 (앱에서만) */
const SUBK='__rk_subs';
const subs=()=>{try{return JSON.parse(localStorage.getItem(SUBK)||'[]');}catch(e){return [];}};
const setSubs=a=>{try{localStorage.setItem(SUBK,JSON.stringify(a));}catch(e){}};
const subsBox=()=>{const w=el('div','margin:10px 0 4px;padding:10px;border:1px solid #eee;border-radius:10px;font-size:13px;');
const render=()=>{w.textContent='';const a=subs();
w.append(el('strong','display:block;font-size:13px;margin-bottom:6px;','구독 목록 '+a.length+'개'));
if(!a.length){w.append(el('p','margin:0;color:#5e5656;font-size:12px;','프로필에서 "이 계정 구독하기"를 누르면 여기에 모여요. 구독한 계정은 새 노트만 차례로 받을 수 있어요.'));return;}
const ul=el('div','display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;');
for(const s of a){const chip=el('span','display:inline-flex;align-items:center;gap:4px;background:#f3ecec;border-radius:999px;padding:3px 4px 3px 10px;');
const lk=el('a','color:#1a1414;text-decoration:none;font-size:12px;',s.nick||s.uid);lk.href='/user/profile/'+s.uid;
const x=el('button','border:0;background:#fff;border-radius:50%;width:22px;height:22px;cursor:pointer;font-size:13px;line-height:22px;padding:0;color:#1a1414;','×');x.title='구독 취소';
x.onclick=()=>{setSubs(subs().filter(v=>v.uid!==s.uid));render();w.dispatchEvent(new Event('subs'));};
chip.append(lk,x);ul.append(chip);}
w.append(ul);
if(NAT&&NAT.runSubs){const b=el('button',bs+'background:#1a1414;min-height:40px;','구독 계정 새 노트 받기 ('+a.length+'개 계정)');b.onclick=()=>{try{NAT.runSubs();}catch(e){}box.remove();};
w.append(b,el('p','margin:4px 0 0;color:#5e5656;font-size:12px;','계정마다 프로필을 차례로 열어 새 노트만 받아요. 메뉴 "저장"에서 자동 확인도 켤 수 있어요.'));}};
render();w.render=render;return w;};
const askUser=t=>{title.textContent=t||'노트나 프로필을 열어 주세요';
msg('노트 하나(주소에 /discovery/item/ 또는 /explore/)나 계정 프로필(주소에 /user/profile/)에서 눌러 주세요. 아래에 주소를 붙여 넣으면 그 화면으로 이동해요. 이동한 뒤 '+(NAT?'Ctrl+S를':'북마크를')+' 한 번 더 누르세요.');
const r=el('div','display:flex;gap:8px;margin-top:6px;');
const inp=el('input','flex:1;min-height:40px;border:1px solid #ccc;border-radius:8px;padding:0 10px;font:16px system-ui,sans-serif;color:#1a1414;background:#fff;');inp.placeholder='rednote.com 노트·프로필 주소';
const b=el('button',bs+'width:auto;margin:0;padding:0 16px;min-height:40px;','이동');
const go=()=>{const v=inp.value.trim();const mm=v.match(/(?:xiaohongshu|rednote)\.com\/[^\s]+/);
if(mm){location.href='https://www.'+mm[0];}else if(/^[0-9a-f]{24}$/.test(v)){location.href='/user/profile/'+v;}else{inp.value='';inp.placeholder='rednote.com 주소를 넣어 주세요';}};
b.onclick=go;inp.onkeydown=e=>{if(e.key==='Enter'){go();}};r.append(inp,b);box.append(r);box.append(el('p','margin:8px 0 0;color:#999;font-size:11px;word-break:break-all;','지금 주소: '+location.origin+location.pathname));inp.focus();
if(NAT&&subs().length){box.append(subsBox());}};

/* 프로필 전체 저장 */
const profile=async uid=>{
let nick='';
try{const ud=raw(raw(raw(ST()).user).userPageData);nick=(raw(raw(ud).basicInfo)||{}).nickname||'';}catch(e){}
if(!nick){const ne=document.querySelector('.user-name,.user-nickname');if(ne){nick=ne.textContent.trim();}}
const fname=safeName(nick)||uid;
title.textContent=(nick||uid)+' · 노트 전체 받기';
const AUTO=window.__RK_AUTO;const auto=!!(AUTO&&AUTO.uid===uid&&NAT);window.__RK_AUTO=null;
const rep=o=>{try{NAT&&NAT.report&&NAT.report(Object.assign({uid,nick:nick||uid,auto},o));}catch(e){}};
let sb=null,sbox=null;
if(NAT){sb=el('button',bs+'color:#ff2442;border:2px solid #ff2442;margin:0 0 8px;min-height:38px;');
const syncSb=()=>{const on=subs().some(s=>s.uid===uid);sb.textContent=on?'★ 구독 중 (누르면 구독 취소)':'☆ 이 계정 구독하기';sb.style.background=on?'#fff4f5':'#fff';};
sb.onclick=()=>{const a=subs();if(a.some(s=>s.uid===uid)){setSubs(a.filter(s=>s.uid!==uid));}else{a.push({uid,nick:nick||uid});setSubs(a);}syncSb();if(sbox){sbox.render();}};
syncSb();box.append(sb);sbox=subsBox();sbox.addEventListener('subs',syncSb);}
try{if(raw(raw(raw(ST()).user).loggedIn)===false){msg('⚠ 로그인이 안 되어 있어요. 로그인하지 않으면 레드노트가 노트 번호를 숨겨서 프로필 전체 받기가 안 돼요. 먼저 로그인해 주세요.').style.cssText='margin:0 0 8px;padding:8px;background:#fff1c2;border-radius:8px;color:#1a1414;font-size:13px;';}}catch(e){}
let doneSet=new Set();
try{localStorage.removeItem('__xhssave_done_'+uid);localStorage.removeItem('__xhssave_day');}catch(e){}
const saveDone=()=>{};
const ss='flex:1;min-height:36px;border:1px solid #ccc;border-radius:8px;padding:0 8px;font:14px system-ui,sans-serif;color:#1a1414;background:#fff;';
const row=el('div','display:flex;gap:8px;align-items:center;margin:6px 0;');
/* 새 노트만: 이 계정 폴더에 있는 가장 최근 파일 날짜를 기준으로 그 이후만 받기 */
let fmax='';if(NAT){try{for(const nm of await NAT.listDir(folderOf(nick||uid,uid))){const m=nm.match(/^(\d{4}-\d{2}-\d{2})_/);if(m&&m[1]>fmax){fmax=m[1];}}}catch(e){}}
const sel=el('select',ss);
for(const [v,t] of [...(NAT?[['new','새 노트만 (지난번 이후)']]:[]),['10','최근 10개'],['30','최근 30개'],['100','최근 100개'],['0','전체']]){const o=el('option',null,t);o.value=v;sel.append(o);}
sel.value=NAT&&(fmax||auto)?'new':'0';
const lab=el('label','display:flex;gap:6px;align-items:center;font-size:13px;white-space:nowrap;');
const vid=el('input');vid.type='checkbox';vid.checked=true;lab.append(vid,el('span',null,'동영상·라이브'));
row.append(sel,lab);box.append(row);

const row2=el('div','display:flex;gap:8px;align-items:center;margin:6px 0;font-size:13px;');
const spd=el('select',ss);
for(const [v,t] of [['mid','보통 (추천 · 노트당 3~6초)'],['slow','느리게 (보안 확인 거의 안 뜸)'],['fast','빠르게 (보안 확인 자주 뜸)']]){const o=el('option',null,t);o.value=v;spd.append(o);}
row2.append(el('span','white-space:nowrap;','속도'),spd);box.append(row2);
const rowP=el('div','display:flex;gap:8px;align-items:center;margin:6px 0;font-size:13px;');
const par=el('select',ss);
for(const [v,t] of [['20','파일 20개씩 동시에'],['10','파일 10개씩 동시에 (빠름)'],['5','5개씩'],['3','3개씩'],['1','하나씩']]){const o=el('option',null,t);o.value=v;par.append(o);}
{const c0=String((AUTO&&AUTO.conc)||window.__RK_CONC||10);par.value=[...par.options].some(o=>o.value===c0)?c0:'10';}
rowP.append(el('span','white-space:nowrap;','동시 받기'),par);box.append(rowP);
const fs2='flex:1;min-width:0;min-height:36px;border:1px solid #ccc;border-radius:8px;padding:0 6px;font:13px system-ui,sans-serif;color:#1a1414;background:#fff;';
const rowD=el('div','display:flex;gap:6px;align-items:center;margin:6px 0;font-size:13px;');
const dFrom=el('input',fs2);dFrom.type='date';dFrom.title='시작 날짜 (이 날짜부터)';
const dTo=el('input',fs2);dTo.type='date';dTo.title='끝 날짜 (이 날짜까지)';
rowD.append(el('span','white-space:nowrap;','기간'),dFrom,el('span',null,'~'),dTo);box.append(rowD);
const dhelp=el('p','margin:0 0 6px;color:#5e5656;font-size:12px;','');box.append(dhelp);
let autoFrom='';
const applyRange=()=>{if(sel.value==='new'){autoFrom=fmax;if(!dFrom.value){dFrom.value=fmax;}if(resumeBox){resumeBox.checked=true;}
dhelp.textContent=fmax?'새 노트만: 폴더에 있는 가장 최근 날짜('+fmax+')부터 받아요. 이미 받은 노트는 건너뛰어요.':'새 노트만: 이 계정은 아직 받은 파일이 없어서 이번에는 전체를 받아요. 다음부터는 새 노트만 받아요.';}
else{if(autoFrom&&dFrom.value===autoFrom){dFrom.value='';}autoFrom='';dhelp.textContent='비워 두면 전체 기간이에요. 시작·끝 날짜 모두 그날을 포함해요.';}};
sel.addEventListener('change',applyRange);
let resumeBox=null;
if(NAT){const lr=el('label','display:flex;gap:6px;align-items:center;font-size:13px;margin:6px 0;padding:8px;background:#fff4f5;border-radius:8px;');
resumeBox=el('input');resumeBox.type='checkbox';resumeBox.checked=true;lr.append(resumeBox,el('span',null,'이어받기: 저장 폴더에 이미 있는 노트는 건너뛰기'));box.append(lr);}
applyRange();
const row3=el('div','display:flex;gap:8px;align-items:center;margin:6px 0;font-size:13px;');
const fmt=el('select',ss);
for(const [v,t] of (NAT?[['native','PC 폴더에 바로 저장 (계정별 폴더)']]:[['500','ZIP (500MB마다 나눠 저장)'],['200','ZIP (200MB마다 나눠 저장)'],['1000','ZIP (1GB마다 나눠 저장)'],['files','파일 하나씩 바로 저장']])){const o=el('option',null,t);o.value=v;fmt.append(o);}
row3.append(el('span','white-space:nowrap;','저장 방식'),fmt);box.append(row3);
const folder=folderOf(nick||uid,uid);if(NAT){box.append(folderLine(folder));}
const go=el('button',bs+'min-height:42px;font-size:14px;','맨 위 노트부터 받기 시작');box.append(go);
const barW=el('div','height:8px;background:#eee;border-radius:4px;margin:12px 0 6px;overflow:hidden;display:none;');
const bar=el('div','height:100%;width:0;background:#ff2442;transition:width .3s;');barW.append(bar);box.append(barW);
const st=msg('범위를 고르고 시작을 눌러 주세요. 받는 동안 이 탭을 닫지 마세요.');
if(sbox){box.append(sbox);}
go.onclick=async()=>{
if(dFrom.value&&dTo.value&&dFrom.value>dTo.value){st.textContent='시작 날짜가 끝 날짜보다 늦어요. 날짜를 확인해 주세요.';return;}
const SP={slow:{a:6000,b:10000,every:15,rest:[60,120]},mid:{a:3000,b:6000,every:20,rest:[30,60]},fast:{a:1200,b:2500,every:0,rest:[0,0]}}[spd.value];
const room=Infinity;let mul=1,caps=0;
const pace=()=>sleep(rnd(SP.a,SP.b)*mul);
for(const c of [sel,vid,fmt,spd,par,dFrom,dTo,resumeBox]){if(c){c.disabled=true;}}
barW.style.display='block';
const lim=sel.value==='new'?Infinity:(+sel.value||Infinity);const mode=fmt.value;const native=mode==='native';const cap=(mode==='files'||native)?0:+mode*1048576;
const since=dFrom.value?new Date(dFrom.value+'T00:00:00').getTime():0;
const until=dTo.value?new Date(dTo.value+'T00:00:00').getTime()+86400000:Infinity;
const inRange=t=>t>=since&&t<until;
/* 이어받기: 폴더에 파일이 있는 노트는 건너뜀. 받다가 끊긴 노트는 따로 기억해 두었다가 다시 받음 */
const skip=!!(resumeBox&&resumeBox.checked);const have=new Set();const PK='__rk_partial_'+folder;let partial=new Set();
try{partial=new Set(JSON.parse(localStorage.getItem(PK)||'[]'));}catch(e){}
const savePartial=()=>{try{localStorage.setItem(PK,JSON.stringify([...partial]));}catch(e){}};
if(skip){try{for(const nm of await NAT.listDir(folder)){const m=nm.match(/_([0-9a-f]{24})_\d+/);if(m){have.add(m[1]);}}}catch(e){}for(const x of partial){have.delete(x);}}
let outN=0,oldN=0,oldStop=false;
let hidden=0,queued=0,warned=false,capHit=false,endCollect=false,collecting=true,skippedN=0,endReached=false;
go.textContent='중지 (받은 데까지 저장)';go.style.background='#1a1414';
go.onclick=()=>{stop=true;endCollect=true;go.disabled=true;go.textContent='멈추는 중…';};
const cst=msg('');
if(skip&&have.size){msg('이어받기: 폴더에 이미 있는 노트 '+have.size+'개는 건너뛰어요.');}
if(since||until!==Infinity){msg('기간: '+(dFrom.value||'처음')+' ~ '+(dTo.value||'지금')+' 노트만 받아요.');}
const posts=[],seen=new Set(),queue=[],toks={};
const addCard=(id,tok,t,sticky)=>{if(!/^[0-9a-f]{24}$/.test(id)||id===uid){return;}
if(tok&&!toks[id]){toks[id]=tok;}
if(seen.has(id)||posts.length>=lim||endCollect){return;}
/* 목록에 날짜가 있으면 기간 밖 노트는 요청 없이 건너뜀. 최신순이라 기간보다 오래된 노트가 계속 나오면 목록 모으기를 끝냄 (고정 노트는 예외) */
if(t&&!inRange(t)){seen.add(id);outN++;if(t<since&&!sticky){oldN++;if(oldN>=3){oldStop=true;endCollect=true;}}return;}
seen.add(id);posts.push(id);
if(skip&&have.has(id)){skippedN++;return;}
queued++;queue.push(id);};
const cardOf=o=>{const nc=raw(o.noteCard||o.note_card)||{};const id=o.noteId||o.note_id||o.id||nc.noteId||nc.note_id;const tok=o.xsecToken||o.xsec_token||nc.xsecToken||nc.xsec_token;
if(typeof id!=='string'||!/^[0-9a-f]{24}$/.test(id)||!tok){if(('noteCard' in o||'note_card' in o)&&!id){hidden++;return true;}return false;}
const us=raw(o.user||nc.user)||{};const ou=us.userId||us.user_id;
const tv=nc.time||o.time||nc.last_update_time||o.last_update_time||0;const t=tv?(tv<1e12?tv*1000:tv):0;
const ii=raw(nc.interactInfo||nc.interact_info||o.interact_info)||{};const sticky=!!(ii.sticky||nc.sticky||o.sticky);
if(!ou||ou===uid){addCard(id,tok,t,sticky);}return true;};
const scanState=()=>{try{let ns=raw(raw(raw(ST()).user).notes);if(Array.isArray(ns)&&Array.isArray(raw(ns[0]))){ns=raw(ns[0]);}if(ns){walk(ns,cardOf,0,new WeakSet());}}catch(e){}
try{const q=raw(raw(raw(ST()).user).noteQueries);const q0=Array.isArray(q)?raw(q[0]):null;if(q0&&q0.hasMore===false){endReached=true;}}catch(e){}};
const scanDom=()=>{for(const a of document.querySelectorAll('a[href]')){const h=a.getAttribute('href')||'';
const m=h.match(/^(?:https?:\/\/[^/]+)?\/(?:explore|user\/profile\/([0-9a-f]{24}))\/([0-9a-f]{24})/);if(!m||(m[1]&&m[1]!==uid)){continue;}
const tk=(h.match(/[?&]xsec_token=([^&#]+)/)||[])[1];let tv='';try{tv=tk?decodeURIComponent(tk):'';}catch(e){tv=tk||'';}addCard(m[2],tv);}};
const blocked=()=>/captcha|website-login|verify/i.test(location.pathname)||!!document.querySelector('iframe[src*="captcha"],[class*="captcha"],[id*="captcha"]');

/* 모으기: 화면을 내리며 목록 수집 */
const collector=async()=>{
let listCap=false;
const feed=(t,u)=>{if(typeof t!=='string'){return;}if(/user_posted/.test(u||'')&&/"has_more"\s*:\s*false/.test(t)){endReached=true;}
if(t.indexOf('xsec_token')<0){return;}try{walk(JSON.parse(t),cardOf,0,new WeakSet());}catch(e){}};
const XP=XMLHttpRequest.prototype,os=XP.send,of=window.fetch;
XP.send=function(){this.addEventListener('load',()=>{try{if(this.status===461||this.status===471){listCap=true;}if(!this.responseType||this.responseType==='text'){feed(this.responseText,this.responseURL);}}catch(e){}});return os.apply(this,arguments);};
window.fetch=function(){const p=of.apply(this,arguments);p.then(r=>{try{if(/user_posted/.test(r.url)){r.clone().text().then(t=>feed(t,r.url),()=>{});}}catch(e){}},()=>{});return p;};
/* 최신 노트 확실히: 페이지를 새로 받아 맨 위 목록부터 */
window.scrollTo(0,0);cst.textContent='최신 노트 목록 확인 중…';
try{const r=await of.call(window,'/user/profile/'+uid,{credentials:'include',cache:'no-store'});const s0=htmlState(await r.text());
let ns=s0&&raw((s0.user||{}).notes);if(Array.isArray(ns)&&Array.isArray(ns[0])){ns=ns[0];}if(ns){walk(ns,cardOf,0,new WeakSet());}}catch(e){}
try{scanState();scanDom();let idle=0,last=-1;
while(!stop&&!endCollect&&posts.length<lim&&idle<5){
const cards=document.querySelectorAll('section.note-item,.note-item');
if(cards.length){cards[cards.length-1].scrollIntoView({block:'end'});}
window.scrollTo(0,document.documentElement.scrollHeight);
cst.textContent='화면을 내리며 노트 모으는 중… '+posts.length+'개 (탭을 그대로 두세요)';
await sleep(rnd(1800,3200)*Math.min(mul,2));
scanState();scanDom();
if(blocked()){while(blocked()&&!stop){cst.textContent='화면에 뜬 보안 확인을 풀어 주세요. 풀면 자동으로 이어서 받아요.';await sleep(2000);}caps++;mul=Math.min(4,mul*1.5);continue;}
if(listCap){listCap=false;await waitCap(async()=>{try{const r=await of.call(window,'/user/profile/'+uid,{credentials:'include',cache:'no-store'});return !isCapR(r);}catch(e){return false;}},location.href);idle=0;continue;}
if(posts.length>last){last=posts.length;idle=0;}
else{if(endReached){break;}idle++;const w=Math.min(30,3*2**idle);
for(let s=w;s>0&&!stop&&!endCollect;s--){cst.textContent='더 불러오길 기다리는 중… '+s+'초 ('+idle+'/5) · '+posts.length+'개 모음';await sleep(1000);}
window.scrollBy(0,-1200);await sleep(900);}}}
finally{XP.send=os;window.fetch=of;}
cst.textContent='목록 모으기 끝 · '+posts.length+'개';};

/* 노트 하나의 원본 정보 */
const CAP={};let capUrl='',capBox=null;
const isCapR=r=>/captcha|website-login|verify/i.test(r.url)||r.status===461||r.status===471||r.status===429;
/* 보안 확인이 뜨면: 받은 것 먼저 저장 → 새 탭에서 풀게 안내 → 통과하면 더 천천히 이어서 */
let autoCap=false;
const waitCap=async(probe,url)=>{caps++;flush();
if(auto){autoCap=true;stop=true;endCollect=true;return;}
title.textContent='보안 확인 필요 · 잠시 멈춤';
capBox=el('div','margin:8px 0;padding:10px;background:#fff1c2;border-radius:10px;font-size:13px;color:#1a1414;');
capBox.append(el('div','font-weight:600;margin-bottom:4px;','레드노트가 보안 확인(캡차)을 요구해요'),el('div',null,'지금까지 받은 건 먼저 저장했어요. 아래 버튼으로 새 탭을 열어 확인을 풀고, 그 탭은 닫고 이 탭으로 돌아오세요. 자동으로 이어서 받아요.'));
const ob=el('button',bs+'margin-top:8px;',NAT?'보안 확인 열기 (새 창)':'보안 확인 열기 (새 탭)');ob.onclick=()=>{if(NAT&&NAT.openWindow){NAT.openWindow(url);}else{window.open(url,'_blank');}};
const cdn=el('div','margin-top:6px;color:#5e5656;');capBox.append(ob,cdn);st.before(capBox);
let w=15;
while(!stop){for(let s=w;s>0&&!stop;s--){cdn.textContent=s+'초 뒤 풀렸는지 확인해요…';await sleep(1000);}
if(stop){break;}cdn.textContent='확인 중…';if(await probe()){break;}w=Math.min(60,w+15);}
if(capBox){capBox.remove();capBox=null;}title.textContent=(nick||uid)+' · 노트 전체 받기';
if(stop){return;}mul=Math.min(4,mul*1.5);
for(let s=20;s>0&&!stop;s--){cst.textContent='보안 확인 통과 · '+s+'초 쉬었다가 더 천천히 이어서 받아요';await sleep(1000);}};
let reqN=0;
const detail=async id=>{reqN++;
const m0=findNote(ST(),id,false);if(m0&&media(m0).length){return m0;}
const tok=toks[id];
const url='/explore/'+id+(tok?'?xsec_token='+encodeURIComponent(tok)+'&xsec_source=pc_user':'');
let r;try{r=await fetch(url,{credentials:'include'});}catch(e){return null;}
if(isCapR(r)){capUrl=/captcha|verify/i.test(r.url)?r.url:location.origin+url;return CAP;}
if(!r.ok||/\/404/.test(r.url)){return null;}
const t=await r.text();const s=htmlState(t);
if(!s){if(/captcha|verifyType/i.test(t)){capUrl=location.origin+url;return CAP;}return null;}
return findNote(s,id,true);};
const getNote=async id=>{let note=await detail(id);
while(note===CAP&&!stop){let got=null;await waitCap(async()=>{const r=await detail(id);if(r===CAP){return false;}got=r;return true;},capUrl);note=got;}
return stop?null:note;};

/* 받기: 맨 위(최신) 노트부터 하나씩 */
const FIRST=12;
let directN=0,n=0,files=0,bytes=0,fail=0,miss=0,zips=0,z=zip(),pend=[],pNew='',pOld='',cur='',badRun=0;
const later=[],laterItems=[],badCnt={};
const flush=()=>{if(!z.count()){return;}zips++;
dl(z.blob(),fname+'_'+String(zips).padStart(3,'0')+'_'+pNew+'~'+pOld+'.zip');
for(const c of pend){doneSet.add(c);}pend=[];saveDone();z=zip();pNew='';pOld='';};
const upd=()=>{bar.style.width=(posts.length?Math.min(100,(n+miss+skippedN)/posts.length*100):0)+'%';
st.textContent='받음 '+n+'개'+(cur?' · 지금 '+cur:'')+(skippedN?' · 이미 있음 '+skippedN:'')+(outN?' · 기간 밖 '+outN:'')+' · 파일 '+files+'개 · '+Math.round(bytes/1048576)+'MB'+(fail?' · 실패 '+fail:'')+(miss?' · 못 읽은 노트 '+miss:'')+(cap&&zips?' · ZIP '+zips+'개 저장됨':'');};
const markDone=id=>{if(cap){pend.push(id);}else{doneSet.add(id);}};
const saveItem=async(x,id,k,d,tm)=>{
/* 앱에서는 파일 서버에서 앱이 직접 받아 디스크로 바로 저장 (화면 쪽 메모리를 안 씀). 안 되면 아래 예전 방식으로 */
if(native&&NAT.saveUrl&&!stop){try{const r=await NAT.saveUrl(folder,d+'_'+id+'_'+pad(k)+(x.live?'_live':''),!!x.v,x.urls);if(r){bytes+=r.size;files++;directN++;return true;}}catch(e){}}
const b=await getBlob(x.urls);if(!b){return false;}
const name=d+'_'+id+'_'+pad(k)+(x.live?'_live':'')+'.'+extOf(b,x.v);
if(cap){const data=new Uint8Array(await b.arrayBuffer());z.add(fname+'/'+name,data,new Date(tm));bytes+=data.length;if(!pNew||d>pNew){pNew=d;}if(!pOld||d<pOld){pOld=d;}}
else if(native){await NAT.saveFile(folder,name,new Uint8Array(await b.arrayBuffer()));bytes+=b.size;}
else{dl(b,fname+'_'+name);bytes+=b.size;await sleep(300);}
files++;return true;};
/* 최신 노트가 담긴 첫 ZIP은 12개만 모이면 바로 저장 */
const maybeFlush=()=>{if(cap&&(z.size()>cap||(!zips&&n>=FIRST))){flush();}};
/* 파일 동시 받기: 사진·동영상 파일은 계정과 상관없는 파일 서버(CDN)에서 받으니 여러 개를 한꺼번에.
   동영상은 메모리를 많이 써서 3개까지. 노트 정보 요청(계정으로 보내는 요청)은 아래에서 하나씩, 간격을 두고 보냄 */
const POOL=Math.max(1,+par.value||10),VPOOL=native&&NAT.saveUrl?POOL:Math.min(3,POOL);let act=0,vact=0;const jobs=[];const pendingNotes=[];
const pump=()=>{while(jobs.length&&act<POOL){const i=jobs.findIndex(j=>!j.x.v||vact<VPOOL);if(i<0){break;}
const j=jobs.splice(i,1)[0];act++;if(j.x.v){vact++;}
(async()=>{let ok=false;try{ok=await saveItem(j.x,j.id,j.k,j.d,j.tm);}catch(e){}act--;if(j.x.v){vact--;}j.done(ok);pump();})();}};
const runJob=(x,id,k,d,tm)=>new Promise(res=>{jobs.push({x,id,k,d,tm,done:res});pump();});
const waitBelow=async m=>{while(!stop&&jobs.length+act>m){await sleep(200);}};
const doNote=async(id,note)=>{
const tm=tms(note.time||note.lastUpdateTime||note.last_update_time);
if(!inRange(tm)){outN++;upd();return;}
n++;const d=ymd(tm);cur=d;
if(native){partial.add(id);savePartial();}
const ms=media(note);let k=0;const ps=[];
for(const x of ms){
if(x.v&&!vid.checked){continue;}
k++;const kk=k;
ps.push(runJob(x,id,kk,d,tm).then(ok=>{if(ok){upd();return true;}if(stop){return null;}
fail++;laterItems.push([x,id,kk,d,tm]);
if(!files&&fail>=4&&!stop){msg('브라우저가 사진 파일 읽기를 막았어요. 노트를 하나씩 열어 저장해 주세요.');stop=true;endCollect=true;}
upd();return false;}));}
pendingNotes.push(Promise.all(ps).then(rs=>{const cut=rs.some(r=>r===null);const bad=rs.filter(r=>r===false).length;
if(bad){badCnt[id]=bad;}
else if(!cut){if(native){partial.delete(id);savePartial();}if(vid.checked||!ms.some(x=>x.v)){markDone(id);}}
maybeFlush();upd();}));
/* 받을 파일이 너무 쌓이면 다음 노트 정보 요청을 잠깐 미룸 */
await waitBelow(POOL*3);};
const downloader=async()=>{
while(!stop){
if(!queue.length){if(!collecting){break;}await sleep(400);continue;}
const id=queue.shift();const t0=Date.now();
const note=await getNote(id);
if(stop){break;}
if(!note){miss++;badRun++;later.push(id);upd();
if(badRun>=5&&!n){msg('노트 내용을 연달아 못 읽었어요. 로그인했는지 확인하고, 노트 하나를 열어 그 화면에서 저장해 보세요.');stop=true;endCollect=true;break;}
await sleep(rnd(1500,3000)*mul);continue;}
badRun=0;
await doNote(id,note);
if(!stop&&(queue.length||collecting)){if(SP.every&&n%SP.every===0){const w=Math.round(rnd(SP.rest[0],SP.rest[1]));for(let s=w;s>0&&!stop;s--){cst.textContent='보안 확인이 안 뜨게 잠깐 쉬는 중… '+s+'초 (파일은 계속 받는 중)';await sleep(1000);}cst.textContent='';}else{await sleep(Math.max(0,rnd(SP.a,SP.b)*mul-(Date.now()-t0)));}}}
await Promise.all(pendingNotes.splice(0));
/* 실패한 노트·파일은 끝에서 한 번 더 */
if(!stop&&(later.length||laterItems.length)){
for(let s=3;s>0&&!stop;s--){cst.textContent='실패한 '+(later.length+laterItems.length)+'개 다시 시도까지 '+s+'초';await sleep(1000);}
for(const id of later.splice(0)){if(stop){break;}cst.textContent='못 읽은 노트 다시 시도 중…';
const note=await getNote(id);if(stop){break;}
if(note){miss--;await doNote(id,note);}await pace();}
await Promise.all(pendingNotes.splice(0));
for(const [x,id,k,d,tm] of laterItems.splice(0)){if(stop){break;}cst.textContent='실패한 파일 다시 시도 중…';
if(await saveItem(x,id,k,d,tm)){fail--;if(badCnt[id]&&!--badCnt[id]){markDone(id);if(native){partial.delete(id);savePartial();}}upd();}await sleep(800);}
cst.textContent='다시 시도 끝'+(fail||miss?' · 끝내 못 받은 것 '+(fail+miss)+'개':'');}
await Promise.all(pendingNotes.splice(0));};

upd();
await Promise.all([collector().catch(e=>{errs.push('모으기 '+e.message);}).finally(()=>{collecting=false;}),downloader()]);
if(aborted){rep({files,error:'패널을 닫아서 취소됨'});return;}
flush();go.disabled=true;
if(sbox){box.append(sbox);}
if(!posts.length&&hidden){rep({files:0,error:'로그인 필요'});title.textContent='로그인이 필요해요';msg('로그인하지 않으면 레드노트가 노트 번호를 숨겨서 프로필 전체 받기를 할 수 없어요. 레드노트에 로그인한 뒤 프로필에서 다시 눌러 주세요. 노트 하나씩 저장은 로그인 없이도 돼요.');go.textContent='끝';return;}
if(!posts.length&&!outN&&!autoCap){rep({files:0,error:'노트를 못 모음'});title.textContent='노트를 못 모았어요';msg('로그인했는지, 프로필의 노트 탭이 보이는지 확인해 주세요. (노트 링크 '+document.querySelectorAll('a[href*="xsec_token"]').length+'개'+(errs.length?' · '+errs.join(' · '):'')+')');go.textContent='끝';return;}
upd();
if(caps){msg('보안 확인 '+caps+'번을 넘기고 받았어요. 다음엔 속도를 "느리게"로 하면 덜 떠요.');}
if(skippedN){msg('폴더에 이미 있던 노트 '+skippedN+'개는 건너뛰었어요.');}
if(outN){msg('기간 밖 노트 '+outN+'개는 받지 않았어요.');}
if(!stop&&lim===Infinity&&!endReached&&!oldStop){msg('목록이 더 늘지 않아 여기서 마무리했어요. 아직 남은 노트가 있다면 잠시 뒤 다시 받아 주세요.');}
title.textContent=files?'완료! 파일 '+files+'개':(skippedN||outN?'새로 받을 노트가 없어요':'받은 파일이 없어요');
go.textContent=files?(cap?'저장했어요 (ZIP '+zips+'개)':'저장했어요'):'끝';
if(native&&files){const ob2=el('button',bs+'background:#1a1414;','저장 폴더 열기');ob2.onclick=()=>{try{NAT.openFolder(folder);}catch(e){}};box.append(ob2);}
if(autoCap){msg('보안 확인(캡차)이 떠서 자동 구독 확인을 멈췄어요. 이 창에서 확인을 풀고 메뉴의 "구독 계정 새 노트 지금 받기"를 다시 눌러 주세요.');title.textContent='보안 확인 필요 · 멈춤';}
rep({files,caps,fail:fail+miss,captcha:autoCap,stopped:stop&&!autoCap,req:reqN});};
/* 구독 자동 확인: 폴더에 있는 가장 최근 날짜부터 새 노트만, 바로 시작 */
if(auto){sel.value='new';applyRange();if(resumeBox){resumeBox.checked=true;}
msg('구독 확인: '+(fmax?fmax+' 이후 새 노트만':'처음이라 전체를')+' 받아요.');
setTimeout(()=>go.click(),800);}
};

/* 어떤 화면인지 */
const path=location.pathname;
let NM=path.match(/\/(?:explore|discovery\/item|user\/profile\/[0-9a-f]{24})\/([0-9a-f]{24})/);
const PM=path.match(/\/user\/profile\/([0-9a-f]{24})\/?$/);
/* 로그인 상태에서는 노트가 팝업으로 열리고 주소가 안 바뀔 수 있어서, 열려 있는 노트 팝업과 페이지 데이터에서도 찾기 */
if(!NM){const ov=[...document.querySelectorAll('#noteContainer,.note-detail-mask,.note-container,[class*="note-detail"]')].find(e=>e.getClientRects().length>0);
if(ov){let oid='';try{const c=raw(raw(raw(ST()).note).currentNoteId);if(typeof c==='string'&&/^[0-9a-f]{24}$/.test(c)){oid=c;}}catch(e){}
if(!oid){for(const a of ov.querySelectorAll('a[href]')){const m=(a.getAttribute('href')||'').match(/\/(?:explore|discovery\/item)\/([0-9a-f]{24})/);if(m){oid=m[1];break;}}}
if(!oid){oid=(ov.innerHTML.match(/(?:explore|discovery\/item)\/([0-9a-f]{24})/)||[])[1]||'';}
if(oid){NM=[null,oid];}}}
if(PM&&!NM){await profile(PM[1]);return;}
if(!NM){askUser();return;}

/* 노트 하나 저장 */
const id=NM[1];
let note=findNote(ST(),id,true);
if(!note||!media(note).length){title.textContent='노트 정보 불러오는 중…';
try{const r=await fetch(location.href,{credentials:'include'});const s=htmlState(await r.text());if(s){note=findNote(s,id,true)||note;}}catch(e){}}
let items=note?media(note):[];
if(!items.length){const seen=new Set();
for(const img of document.querySelectorAll('.note-slider img,.swiper-slide img,#noteContainer img,.media-container img,.note-detail-mask img')){
const w=img.naturalWidth||img.width;if(w<300){continue;}const s=img.currentSrc||img.src;
if(s&&!s.startsWith('data:')&&!seen.has(s)){seen.add(s);const t=tokenOf(s);items.push({v:0,urls:[...(t?['https://ci.xiaohongshu.com/'+t]:[]),s],th:s});}}}
if(!items.length){askUser('이 화면에서는 사진을 못 찾았어요');return;}
const us=note?(raw(note.user||{})||{}):{};
const uid=us.userId||us.user_id||'';const nick=us.nickname||'';
const fname=safeName(nick)||uid||'xhs';
const d=ymd(tms(note&&note.time));
title.textContent=items.length+'개 찾았어요'+(nick?' · '+nick:'');
if(note&&(note.title||note.desc)){box.append(el('p','margin:0 0 10px;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;',note.title||note.desc));}
if(uid){const ac=el('button',bs+'background:#fff;color:#ff2442;border:2px solid #ff2442;margin:0 0 4px;min-height:42px;font-size:14px;',(nick||'이 계정')+' 노트 전체 받기');
ac.onclick=()=>{location.href='/user/profile/'+uid;};
box.append(ac,el('p','margin:0 0 10px;color:#5e5656;font-size:12px;',NAT?'프로필로 이동한 뒤 Ctrl+S를 한 번 더 누르세요.':'프로필로 이동해요. 이동한 뒤 북마크를 한 번 더 누르세요.'));}
const nfolder=folderOf(nick||uid,uid);if(NAT){box.append(folderLine(nfolder));}
const save=async(it,i,quiet)=>{
if(NAT&&NAT.saveUrl){try{const r=await NAT.saveUrl(nfolder,d+'_'+id+'_'+pad(i+1)+(it.live?'_live':''),!!it.v,it.urls);if(r){return true;}}catch(e){}}
const b=await getBlob(it.urls);
if(b){const nm=d+'_'+id+'_'+pad(i+1)+(it.live?'_live':'')+'.'+extOf(b,it.v);
if(NAT){try{await NAT.saveFile(nfolder,nm,new Uint8Array(await b.arrayBuffer()));return true;}catch(e){return false;}}
dl(b,fname+'_'+nm);return true;}
if(!quiet){window.open(it.urls[0],'_blank','noopener');}return false;};
const tools=el('div','display:flex;gap:8px;margin:0 0 12px;');
if(items.length>1){
const all=el('button',bs+'background:#1a1414;margin:0;min-height:42px;font-size:14px;flex:1;','전체 '+items.length+'개 저장');
const note2=el('p','margin:-6px 0 10px;color:#5e5656;font-size:12px;');
all.onclick=async()=>{all.disabled=true;let c=0,bad=0,next=0;
/* 앱에서는 10개씩 동시에, 브라우저에서는 다운로드 창이 막히지 않게 하나씩 */
const W=NAT?Math.min(10,items.length):1;
const worker=async()=>{while(next<items.length&&!(bad&&!NAT)){const i=next++;const ok=await save(items[i],i,true);
if(ok){c++;}else{bad++;}all.textContent='저장 중… '+(c+bad)+'/'+items.length;if(!NAT){await sleep(450);}}};
await Promise.all([...Array(W)].map(worker));
if(bad){note2.textContent=NAT?bad+'개는 저장하지 못했어요. 그 사진의 "저장"을 다시 눌러 주세요.':'브라우저가 바로 저장을 막았어요. 아래 각 사진의 "원본 열기"로 저장해 주세요.';}
all.textContent=c+'개 저장 완료';all.disabled=false;};
tools.append(all);box.append(tools,note2);}
const grid=el('div','display:grid;grid-template-columns:1fr 1fr;gap:10px;');
items.forEach((it,i)=>{
const cell=el('div','position:relative;');
const im=el('img','display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:10px;background:#eee;');im.src=it.th||'';im.alt='';im.referrerPolicy='no-referrer-when-downgrade';
cell.append(im);
if(it.v){cell.append(el('span','position:absolute;top:6px;left:6px;background:rgba(0,0,0,.7);color:#fff;font-size:11px;padding:2px 6px;border-radius:6px;',it.live?'라이브':'동영상'));}
const b=el('button',bs,'저장');
b.onclick=async()=>{b.textContent='저장 중…';const ok=await save(it,i,false);b.textContent=ok?'저장됨':'새 탭에서 열었어요';};
const lk=el('a','display:block;text-align:center;margin-top:4px;font-size:12px;color:#5e5656;','원본 열기');lk.href=it.urls[0];lk.target='_blank';lk.rel='noopener';
cell.append(b,lk);grid.append(cell);});
box.append(grid);
})();