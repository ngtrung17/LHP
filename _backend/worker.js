const ORIGINS = new Set(['https://ngtrung17.github.io','https://on-tap-luat-hien-phap-trung.nguy-n-trung-3585.chatgpt.site']);
const TOKEN_RE=/^[A-Za-z0-9_-]{32,64}$/;
const headers=(req)=>{const origin=req.headers.get('Origin');return {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','vary':'Origin',...(ORIGINS.has(origin)?{'access-control-allow-origin':origin,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type, Authorization','access-control-max-age':'600'}:{})}};
const res=(req,data,status=200)=>new Response(JSON.stringify(data),{status,headers:headers(req)});
const error=(req,message,status=400)=>res(req,{error:message},status);
async function digest(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(c=>c.toString(16).padStart(2,'0')).join('')}
function makeToken(){let b=crypto.getRandomValues(new Uint8Array(24));return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function body(req){const t=await req.text();if(t.length>120000)throw new Error('size');return JSON.parse(t)}
async function authorize(req,db){const t=(req.headers.get('authorization')||'').replace(/^Bearer /,'');if(!TOKEN_RE.test(t))return null;return db.prepare('SELECT id,nickname,locked,hidden FROM players WHERE token_hash=?').bind(await digest(t)).first()}
async function profile(db,p){const q=await db.prepare('SELECT question_id FROM solved WHERE player_id=?').bind(p.id).all();return {locked:!!p.locked,hidden:!!p.hidden,nickname:p.nickname,score:q.results.length,solved:q.results.map(x=>x.question_id)}}
async function leaderboard(db){const list=await db.prepare('SELECT p.nickname, COUNT(s.question_id) AS score FROM players p LEFT JOIN solved s ON p.id=s.player_id WHERE p.hidden=0 GROUP BY p.id,p.nickname ORDER BY score DESC,p.nickname COLLATE NOCASE ASC LIMIT 100').all();let prev=-1,rank=0;return list.results.map((x,i)=>{if(x.score!==prev)rank=i+1;prev=x.score;return {rank,nickname:x.nickname,score:x.score}})}
export default {async fetch(req,env){
  const u=new URL(req.url), path=u.pathname.replace(/\/$/,'')||'/';
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:headers(req)});
  if(path==='/'||path==='/api/health')return res(req,{ok:true,service:'LHP standings',version:2});
  if(!env.DB)return error(req,'Dịch vụ chưa sẵn sàng.',503);
  const db=env.DB;
  try{
    if(path==='/admin'||path==='/api/admin')return await handleAdmin(req,env,path,u.origin);
    if(path==='/api/leaderboard'&&req.method==='GET')return res(req,{players:await leaderboard(db)});
    if(path==='/api/register'&&req.method==='POST'){
      const input=await body(req),nickname=typeof input.nickname==='string'?input.nickname.trim().normalize('NFC').replace(/\s+/g,' '):'';
      if(nickname.length<2||nickname.length>28||!/^([\p{L}\p{N} _.-])+$/u.test(nickname))return error(req,'Biệt danh 2–28 ký tự; chỉ dùng chữ, số, dấu cách, gạch và dấu chấm.');
      const token=makeToken(),id=crypto.randomUUID(),hash=await digest(token);
      try{await db.prepare('INSERT INTO players(id,nickname,token_hash,created_at) VALUES(?,?,?,?)').bind(id,nickname,hash,Date.now()).run()}
      catch(e){if(String(e).includes('UNIQUE'))return error(req,'Biệt danh đã tồn tại. Chọn tên khác hoặc khôi phục tài khoản.',409);throw e}
      return res(req,{nickname,score:0,solved:[],recoveryCode:token},201);
    }
    if(path==='/api/me'&&req.method==='GET'){const player=await authorize(req,db);if(!player)return error(req,'Mã khôi phục không hợp lệ.',401);return res(req,await profile(db,player))}
    if(path==='/api/answers'&&req.method==='POST'){
      const p=await authorize(req,db);if(!p)return error(req,'Vui lòng khôi phục tài khoản.',401);
      if(p.locked)return res(req,await profile(db,p));
      const input=await body(req);
      if(!Array.isArray(input.answers)||input.answers.length>600)return error(req,'Danh sách câu trả lời không hợp lệ.');
      const seen=new Set(),accepted=[];
      for(const a of input.answers){if(!a||typeof a.id!=='string'||!Number.isInteger(a.option)||a.option<0||a.option>3||!Object.hasOwn(KEY,a.id)||seen.has(a.id))continue;seen.add(a.id);if(KEY[a.id]===a.option)accepted.push(a.id)}
      const now=Date.now();
      for(let i=0;i<accepted.length;i+=80){
        const q=accepted.slice(i,i+80).map(id=>db.prepare('INSERT OR IGNORE INTO solved(player_id,question_id,solved_at) SELECT id,?,? FROM players WHERE id=? AND locked=0').bind(id,now,p.id));
        if(q.length)await db.batch(q);
      }
      return res(req,await profile(db,p));
    }
    return error(req,'Không tìm thấy.',404);
  }catch(e){if(e instanceof SyntaxError||e.message==='size')return error(req,'Dữ liệu không hợp lệ.');return error(req,'Dịch vụ bảng xếp hạng đang bận. Vui lòng thử lại.',503)}
}};

const KEY={"1-1":3,"1-2":3,"1-3":2,"1-4":0,"1-5":2,"1-6":2,"1-7":1,"1-8":3,"1-9":2,"1-10":3,"1-11":1,"1-12":1,"1-13":0,"1-14":0,"1-15":3,"1-16":3,"1-17":2,"1-18":3,"1-19":0,"1-20":1,"1-21":1,"1-22":3,"1-23":0,"1-24":3,"1-25":0,"1-26":0,"1-27":1,"1-28":2,"1-29":3,"1-30":3,"1-31":3,"1-32":2,"1-33":3,"1-34":0,"1-35":2,"1-36":3,"1-37":3,"1-38":2,"1-39":0,"1-40":2,"1-41":0,"1-42":1,"1-43":3,"1-44":2,"1-45":2,"1-46":3,"1-47":0,"1-48":0,"1-49":1,"1-50":0,"1-51":3,"1-52":2,"1-53":0,"1-54":0,"1-55":2,"1-56":3,"1-57":3,"1-58":0,"1-59":2,"1-60":0,"1-61":2,"1-62":3,"1-63":1,"1-64":0,"1-65":1,"1-66":3,"1-67":3,"2-1":2,"2-2":0,"2-3":0,"2-4":1,"2-5":1,"2-6":1,"2-7":0,"2-8":2,"2-9":1,"2-10":1,"2-11":3,"2-12":1,"2-13":2,"2-14":3,"2-15":0,"2-16":0,"2-17":3,"2-18":2,"2-19":1,"2-20":1,"2-21":1,"2-22":2,"2-23":2,"2-24":1,"2-25":0,"2-26":2,"2-27":1,"2-28":3,"2-29":0,"2-30":2,"2-31":1,"2-32":0,"2-33":0,"2-34":1,"2-35":1,"2-36":0,"2-37":3,"2-38":0,"2-39":2,"2-40":3,"2-41":1,"2-42":3,"2-43":2,"2-44":1,"2-45":1,"2-46":3,"2-47":1,"2-48":0,"2-49":3,"3-1":0,"3-2":1,"3-3":2,"3-4":3,"3-5":3,"3-6":2,"3-7":0,"3-8":1,"3-9":1,"3-10":1,"3-11":0,"3-12":3,"3-13":1,"3-14":1,"3-15":3,"3-16":2,"3-17":1,"3-18":1,"3-19":3,"3-20":1,"3-21":1,"3-22":2,"3-23":0,"3-24":0,"3-25":1,"3-26":2,"3-27":3,"3-28":0,"3-29":1,"3-30":3,"3-31":3,"3-32":2,"3-33":3,"3-34":1,"3-35":2,"3-36":2,"3-37":3,"3-38":3,"3-39":1,"3-40":3,"3-41":0,"3-42":0,"3-43":2,"3-44":1,"4-1":0,"4-2":2,"4-3":2,"4-4":3,"4-5":1,"4-6":1,"4-7":2,"4-8":0,"4-9":3,"4-10":1,"4-11":0,"4-12":3,"4-13":3,"4-14":2,"4-15":1,"4-16":1,"4-17":2,"4-18":0,"4-19":3,"4-20":1,"4-21":0,"4-22":1,"4-23":0,"4-24":0,"4-25":2,"4-26":2,"4-27":1,"4-28":3,"4-29":3,"4-30":2,"4-31":2,"4-32":3,"4-33":2,"4-34":2,"4-35":1,"4-36":2,"4-37":2,"4-38":0,"4-39":2,"4-40":3,"4-41":0,"4-42":0,"5-1":2,"5-2":0,"5-3":2,"5-4":0,"5-5":3,"5-6":3,"5-7":1,"5-8":0,"5-9":1,"5-10":1,"5-11":2,"5-12":2,"5-13":3,"5-14":3,"5-15":3,"5-16":3,"5-17":0,"5-18":0,"5-19":1,"5-20":1,"5-21":1,"5-22":2,"5-23":1,"6-1":2,"6-2":2,"6-3":1,"6-4":1,"6-5":3,"6-6":1,"6-7":1,"6-8":0,"6-9":3,"6-10":3,"6-11":0,"6-12":2,"6-13":1,"6-14":0,"6-15":2,"6-16":1,"6-17":2,"6-18":1,"6-19":3,"6-21":1,"6-22":0,"6-23":0,"6-24":1,"6-25":3,"6-26":0,"6-27":0,"6-28":0,"6-29":0,"6-30":0,"6-31":0,"6-32":0,"6-33":1,"6-34":3,"6-35":2,"6-36":3,"6-37":2,"6-38":3,"6-39":3,"6-40":0,"6-41":2,"6-42":1,"6-43":1,"6-44":1,"6-45":1,"6-46":0,"6-47":0,"6-48":1,"6-49":0,"6-50":3,"6-51":0,"6-52":1,"6-53":3,"6-54":1,"6-55":2,"6-56":2,"6-57":1,"6-58":3,"6-59":2,"6-60":3,"6-61":3,"6-62":3,"6-63":2,"6-64":0,"6-65":1,"6-66":1,"6-67":2,"6-68":0,"6-69":2,"6-70":1,"6-71":3,"6-72":2,"6-73":2,"6-74":2,"6-75":1,"6-76":1,"6-77":3,"6-78":3,"6-79":0,"6-80":1,"6-81":2,"6-82":3,"6-83":2,"6-84":1,"6-85":1,"6-86":1,"6-87":0,"6-88":2,"6-89":1,"6-90":3,"6-91":3,"6-92":3,"6-93":1,"6-94":0,"6-95":0,"6-96":2,"6-97":1,"6-98":2,"6-99":2,"6-100":1,"6-101":2,"6-103":0,"6-104":1,"6-105":3,"7-1":1,"7-2":1,"7-3":0,"7-4":2,"7-5":1,"7-6":1,"7-7":2,"7-8":1,"7-9":1,"7-10":3,"7-11":2,"7-12":1,"7-13":2,"7-14":2,"7-15":3,"7-16":3,"7-17":2,"7-18":2,"7-19":1,"7-20":3,"7-21":0,"7-22":0,"7-23":3,"7-24":2,"7-25":3,"7-26":3,"7-27":1,"7-28":3,"7-29":0,"7-30":0,"7-31":2,"7-32":3,"8-1":2,"8-2":2,"8-3":0,"8-4":3,"8-5":0,"8-6":2,"8-7":1,"8-8":1,"8-9":2,"8-10":3,"8-11":1,"8-12":2,"8-13":0,"8-14":1,"8-15":3,"8-16":0,"8-17":0,"8-18":3,"8-19":2,"8-20":3,"8-21":1,"8-22":3,"8-23":1,"8-24":3,"8-25":0,"8-26":3,"8-27":2,"8-28":2,"8-29":2,"8-30":0,"8-31":0,"8-32":1,"8-33":2,"8-34":2,"8-35":0,"8-36":0,"8-37":0,"8-38":1,"8-39":0,"8-40":2,"8-41":0,"8-42":2,"8-43":0,"8-44":1,"8-45":3,"8-46":0,"8-47":2,"8-48":3,"8-49":3,"8-50":0,"8-51":0,"8-52":0,"8-53":2,"8-54":1,"8-55":3,"8-56":0,"8-57":2,"8-58":1,"8-59":0,"8-60":3,"8-61":1,"8-62":1,"8-63":2,"8-64":1,"8-65":0,"8-66":1,"8-67":3,"8-68":0,"8-69":3,"8-70":3,"9-1":3,"9-2":1,"9-3":1,"9-5":3,"9-6":3,"9-7":1,"9-8":3,"9-9":2,"9-10":1,"9-12":3,"9-13":0,"9-14":3,"9-15":2,"9-16":1,"9-17":0,"9-18":0,"9-19":1,"9-20":2,"9-21":1,"9-22":3,"9-23":3,"9-24":2,"9-25":1,"9-26":0,"9-27":3,"9-28":2,"9-29":1,"9-31":3,"9-33":0,"9-34":0,"9-36":2,"9-37":1,"9-38":3,"9-39":2,"9-40":2,"9-41":1,"9-42":0,"9-43":1,"9-44":0,"9-46":0,"9-48":2,"9-49":3,"9-50":0,"9-52":2,"9-53":2,"9-55":2,"9-56":0,"9-57":3,"9-58":0,"9-59":1,"9-60":1,"9-63":0,"9-64":2,"9-65":0,"9-66":0,"9-67":0,"9-68":2,"9-69":2,"9-70":1,"9-71":0,"9-73":1,"9-74":2,"9-75":2,"9-76":2,"9-77":2,"9-79":1,"10-1":3,"10-2":2,"10-3":1,"10-4":0,"10-5":1,"10-6":1,"10-7":0,"10-8":2,"10-9":3,"10-10":1,"10-11":3,"10-12":3,"10-13":2,"10-14":1,"10-15":2,"10-16":2,"10-17":0,"10-18":2,"10-19":1,"10-20":3,"10-21":2,"10-22":2,"10-23":3,"10-24":0,"10-25":2,"10-26":1,"10-27":0,"10-28":2,"10-29":2,"10-30":3,"10-31":0,"10-32":2,"10-33":0,"10-34":1,"10-35":0,"10-36":1,"10-37":0,"10-39":0,"10-40":3,"10-41":0,"10-42":2,"10-43":0,"10-45":1,"10-46":3,"10-47":1,"10-48":2,"10-49":1,"10-50":3,"10-51":0,"10-52":1,"10-53":3,"10-55":2,"10-56":1,"10-57":0,"10-58":2,"10-59":1,"10-60":0,"10-61":3,"10-62":1,"10-63":3,"10-64":1,"10-65":1,"10-66":1,"10-67":1,"10-68":3,"10-69":3,"10-70":2,"10-71":3,"10-73":1,"10-74":2,"10-75":2,"10-76":0,"10-77":1,"10-78":2,"10-79":3,"10-80":3,"10-81":0,"10-82":3,"10-83":0,"10-84":0,"10-85":3,"10-86":1,"10-87":0,"10-88":0,"10-89":2,"10-90":3,"10-91":0,"10-92":2,"10-93":2,"10-94":3,"10-95":1,"10-96":0,"10-97":3,"10-98":1,"10-99":2,"10-100":2};

// Hosted authentication supplies the identity. The public quiz tokens have no admin role.
async function handleAdmin(req,env,path,origin){
 const db=env.DB, page=path==='/admin', method=req.method;
 const subject=req.headers.get('oai-authenticated-user-id');
 const email=req.headers.get('oai-authenticated-user-email');
 const deny=()=>page?portal(false,'Tài khoản này không có quyền quản trị.',403):error(req,'Không có quyền quản trị.',403);
 if(!subject||!email)return page?portal(false,'Đăng nhập bằng tài khoản ChatGPT của chủ trang.'):error(req,'Vui lòng đăng nhập.',401);
 if(!env.LHP_OWNER_EMAIL||email.toLowerCase()!==env.LHP_OWNER_EMAIL.toLowerCase())return deny();
 if(page&&method==='GET'){
   await db.prepare('INSERT OR IGNORE INTO admin_owner(slot,subject) VALUES(1,?)').bind(subject).run();
 }
 const owner=await db.prepare('SELECT subject FROM admin_owner WHERE slot=1').first();
 if(!owner||owner.subject!==subject)return deny();
 if(page)return portal(true);
 if(method==='GET'){
   const players=await db.prepare('SELECT p.id,p.nickname,p.hidden,p.locked,COUNT(s.question_id) score FROM players p LEFT JOIN solved s ON s.player_id=p.id GROUP BY p.id ORDER BY score DESC,p.nickname COLLATE NOCASE').all();
   const history=await db.prepare('SELECT p.nickname,m.action,m.changed_at FROM moderation_log m JOIN players p ON m.player_id=p.id ORDER BY m.id DESC LIMIT 50').all();
   return res(req,{players:players.results,history:history.results});
 }
 if(method!=='POST'||req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return deny();
 const {action,id}=await body(req);
 const ops={hide:'hidden=1',restore:'hidden=0',lock:'locked=1',unlock:'locked=0'};
 if(!Object.hasOwn(ops,action)||typeof action!=='string'||typeof id!=='string')return error(req,'Thao tác không hợp lệ.');
 if(!await db.prepare('SELECT id FROM players WHERE id=?').bind(id).first())return error(req,'Không tìm thấy hồ sơ.',404);
 await db.batch([db.prepare('UPDATE players SET '+ops[action]+' WHERE id=?').bind(id),
 db.prepare('INSERT INTO moderation_log(player_id,action,changed_at) VALUES(?,?,?)').bind(id,action,Date.now())]);
 return res(req,{ok:true});
}
function portal(ok,message='',status=200){
 const nonce=makeToken();
 const html=`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Quản trị · Luật Hiến pháp</title><style>
 *{box-sizing:border-box}body{font:16px/1.55 system-ui;color:#102340;background:#edf3fa;margin:0 auto;width:min(94%,880px);padding:30px 0}
 header,.entry,.buttons,nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
 h1{letter-spacing:-.05em;line-height:1.15;font-size:clamp(32px,6vw,52px)}a{color:#164ab3}
 section,.entry{background:white;padding:18px;border:1px solid #d5dfed;border-radius:18px;margin:10px 0}
 button,select,input,.signin{font:inherit;min-height:44px;padding:9px 14px;border:1px solid #ccd8e6;background:white;border-radius:12px;color:#102340}
 button,.signin{cursor:pointer;font-weight:650;font-size:14px}.signin{display:inline-block;text-decoration:none;background:#154cca;color:white}
 input{min-width:0;flex:1}button:hover{background:#e1edff}.danger{color:#a8203d}small{display:block;color:#48617e;font-size:14px}b{overflow-wrap:anywhere}p{margin:10px 0}
 details{margin-top:22px}summary{cursor:pointer}button:disabled{opacity:.55}.buttons{justify-content:flex-start}
 @media(max-width:550px){.buttons{width:100%}.buttons button{flex:1}input{flex-basis:100%}}
 </style><header><a href="https://ngtrung17.github.io/LHP/">Luật Hiến pháp</a>${ok||status===403?'<a href="/signout-with-chatgpt?return_to=%2Fadmin" target="_top">Đăng xuất</a>':''}</header>
 <h1>Quản trị bảng xếp hạng</h1>${!ok?`<section><p>${message}</p><a class="signin" href="/signin-with-chatgpt?return_to=%2Fadmin" target="_top">Đăng nhập với ChatGPT</a></section>`:`
 <section><b id="totals">Đang tải…</b><p>Gỡ khỏi bảng vẫn giữ hồ sơ và điểm. Khóa điểm sẽ ngừng cộng điểm mới cho đến khi mở lại.</p>
 <nav><input id="find" aria-label="Tìm biệt danh" type="search" placeholder="Tìm biệt danh"><select id="scope" aria-label="Lọc hồ sơ"><option value="">Tất cả</option><option value="hidden">Đã gỡ</option><option value="locked">Đã khóa</option></select><button id="refresh">Làm mới</button></nav></section>
 <div id="message" role="status"></div><main></main><details><summary>50 thao tác gần nhất</summary><section id="log"></section></details>
 <script nonce="${nonce}">
 const $=s=>document.querySelector(s),names={hide:'Gỡ khỏi bảng',restore:'Khôi phục',lock:'Khóa điểm',unlock:'Mở khóa'};
 let list=[],busy=false;
 function el(tag,text,cls=''){let x=document.createElement(tag);x.textContent=text;x.className=cls;return x}
 async function api(args){
  const r=await fetch('/api/admin',{cache:'no-store',...args}),d=await r.json();
  if(!r.ok)throw Error(d.error||'Hãy tải lại trang.');return d;
 }
 function draw(){
  const main=$('main');main.replaceChildren();
  for(const p of list){
   if(($('#scope').value&&!p[$('#scope').value])||!p.nickname.toLowerCase().includes($('#find').value.trim().toLowerCase()))continue;
   const row=el('div','','entry'),info=el('div',''),buttons=el('div','','buttons');
   info.append(el('b',p.nickname),el('small',p.score+' điểm · '+(p.hidden?'Đã gỡ':'Đang tham gia')+(p.locked?' · Đã khóa':'')));
   for(const action of [p.locked?'unlock':'lock',p.hidden?'restore':'hide']){
    const btn=el('button',names[action],action==='hide'?'danger':'');
    btn.onclick=async()=>{
     if(busy||!confirm(names[action]+' cho “'+p.nickname+'” ('+p.score+' điểm)?'))return;
     busy=true;btn.disabled=true;
     try{await api({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id:p.id})});await load(names[action]+' thành công · '+p.nickname)}
     catch(e){$('#message').textContent=e.message}finally{busy=false;btn.disabled=false}
    }; buttons.append(btn)
   }
   row.append(info,buttons);main.append(row);
  }
  if(!main.children.length)main.textContent='Không có hồ sơ phù hợp.';
 }
 async function load(note=''){
  try{const data=await api();list=data.players;draw();
   $('#message').textContent=note;
   $('#totals').textContent=list.length+' hồ sơ · '+list.filter(p=>p.hidden).length+' đã gỡ · '+list.filter(p=>p.locked).length+' đã khóa';
   $('#log').replaceChildren(...data.history.map(x=>el('p',new Date(x.changed_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+' · '+names[x.action]+' · '+x.nickname)));
   if(!data.history.length)$('#log').textContent='Chưa có thay đổi.';
  }catch(e){$('#message').textContent=e.message}
 }
 $('#find').oninput=draw;$('#scope').onchange=draw;$('#refresh').onclick=()=>load();load();
 </script>`}</html>`;
 return new Response(html,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"}})
}
