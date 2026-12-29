"use strict";
(() => {
const API="https://lhp-diem-on-tap.nguy-n-trung-3585.chatgpt.site";
const STORAGE="lhp-ranked-v1";
let state={token:null,nickname:null,score:0,solved:[],pending:{}};
try{const stored=JSON.parse(localStorage.getItem(STORAGE)||"null");if(stored?.token)state={...state,...stored}}catch{}
const strip=document.querySelector("#rank-strip"), modal=document.querySelector("#rank-dialog"), body=document.querySelector("#rank-dialog-body"), title=document.querySelector("#dialog-title");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let sending=false,queueTimer=null,modalKind=null;
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(state))}catch{}}
async function request(path, {method="GET",payload,token}={}) {
 const headers={};if(payload!==undefined)headers["Content-Type"]="application/json";if(token)headers.Authorization="Bearer "+token;
 const resp=await fetch(API+path,{method,headers,body:payload===undefined?undefined:JSON.stringify(payload),cache:"no-store",credentials:"omit"});
 let data;try{data=await resp.json()}catch{throw new Error("Không kết nối được máy chủ. Thử lại sau.")}
 if(!resp.ok)throw Object.assign(new Error(data.error||"Không thể kết nối."),{status:resp.status});
 return data;
}
function renderStrip(){
 const signed=!!state.token&&!!state.nickname;
 document.querySelector("#account-label").textContent=signed?state.nickname.slice(0,12):"Biệt danh";
 strip.innerHTML=signed?`<div><span class="eyebrow">ĐIỂM ĐÃ XÁC THỰC</span><strong style="display:block">${esc(state.nickname)} · ${Number(state.score)||0} điểm</strong><p>${state.locked?"Tạm khóa nhận điểm":state.hidden?"Đã gỡ khỏi bảng xếp hạng":Object.keys(state.pending).length?"Có điểm đang chờ đồng bộ":"Mỗi câu đúng chỉ được +1 điểm."}</p></div><div class="filter"><button class="secondary" data-rank="account">Hồ sơ</button><button class="primary" data-rank="board">Bảng xếp hạng</button></div>`:`<div><span class="eyebrow">CHALLENGE · LHP</span><strong style="display:block">Cùng bạn bè chinh phục 592 điểm</strong><p>Nhập biệt danh để tính điểm; học không đăng nhập vẫn được.</p></div><div class="filter"><button class="secondary" data-rank="board">Bảng xếp hạng</button><button class="primary" data-rank="account">Tham gia</button></div>`;
 strip.querySelectorAll("[data-rank]").forEach(b=>b.onclick=()=>b.dataset.rank==="board"?showBoard():showAccount());
}
function open(kind){modalKind=kind;title.textContent=kind==="board"?"Bảng xếp hạng":"Hồ sơ ôn tập";if(!modal.open)modal.showModal()}
function updateProfile(p,token=state.token){state={...state,token,locked:!!p.locked,hidden:!!p.hidden,nickname:p.nickname,score:p.score,solved:p.solved||[],pending:state.pending||{}};for(const id of state.solved)delete state.pending[id];save();window.LHPProgress?.restore(state.nickname,state.solved);renderStrip()}
function msg(text){const el=body.querySelector(".error");if(el)el.textContent=text;}
function setBusy(form,on){form.querySelectorAll("button,input").forEach(el=>el.disabled=on)}
function showAccount(reveal=false){open("account");
 if(state.token&&state.nickname){
 body.innerHTML=`<div class="rank-profile"><div><span class="eyebrow">BIỆT DANH</span><br><strong>${esc(state.nickname)}</strong></div><div class="points">${state.score} <small style="font-size:13px">điểm</small></div></div><p class="muted">Đã hoàn thành ${state.solved.length} câu có điểm. Mã khôi phục cho phép bạn lấy lại hồ sơ trên thiết bị khác.</p>
 ${reveal?`<div class="code">${esc(state.token)}</div><button class="primary" id="copy-code">Sao chép mã khôi phục</button><p class="warning">Giữ kín mã này. Ai có mã đều có thể sử dụng hồ sơ của bạn. Máy chủ chỉ lưu mã băm, không lưu mã gốc.</p>`:'<button class="secondary" id="show-code">Hiện mã khôi phục</button>'}
 <button class="secondary" id="reload-profile">Đồng bộ điểm</button><button class="secondary" id="logout">Đăng xuất khỏi thiết bị</button><div class="error" role="alert"></div>`;
 body.querySelector("#show-code")?.addEventListener("click",()=>showAccount(true));
 body.querySelector("#copy-code")?.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(state.token);body.querySelector("#copy-code").textContent="Đã sao chép ✓"}catch{msg("Hãy nhấn giữ vào mã và chọn sao chép.")}});
 body.querySelector("#reload-profile").onclick=async()=>{try{await sync();await refresh();showAccount(reveal)}catch(e){msg(e.message)}};
 body.querySelector("#logout").onclick=()=>{if(window.LHPProgress?.isActive()){msg("Hãy nộp hoặc rời bài đang làm trước khi đăng xuất.");return;}if(!confirm("Bạn đã lưu mã khôi phục? Đăng xuất sẽ xóa mã trên thiết bị này."))return;state={token:null,nickname:null,score:0,solved:[],pending:{}};save();window.LHPProgress?.restore(null);renderStrip();showAccount()};
 return;
 }
 body.innerHTML=`<p class="muted">Chơi cùng bạn bè, không cần email, số điện thoại hoặc mật khẩu. Biệt danh và điểm sẽ xuất hiện công khai trên bảng xếp hạng.</p>
 <form id="new-profile"><label>Biệt danh công khai<input name="nickname" maxlength="28" minlength="2" placeholder="VD: Minh H." autocomplete="off" required></label><button class="primary" type="submit">Tạo hồ sơ &amp; mã khôi phục</button></form>
 <div class="hr"></div><p class="eyebrow">ĐÃ CÓ HỒ SƠ?</p><form id="restore-profile"><label>Mã khôi phục<input name="code" type="password" autocomplete="off" placeholder="Nhập mã đã lưu" required></label><button class="secondary" type="submit">Khôi phục hồ sơ</button></form><div class="error" role="alert"></div><p class="warning">Mã dùng để lấy lại điểm số. Không nhập mật khẩu thật hoặc thông tin cá nhân vào biệt danh.</p>`;
 body.querySelector("#new-profile").onsubmit=async e=>{e.preventDefault();if(window.LHPProgress?.isActive()){msg("Hãy nộp hoặc rời bài đang làm trước khi tạo hồ sơ.");return;}let form=e.currentTarget,nickname=new FormData(form).get("nickname");setBusy(form,true);msg("");try{const p=await request("/api/register",{method:"POST",payload:{nickname}});state={token:p.recoveryCode,nickname:p.nickname,score:0,solved:[],pending:{}};updateProfile(p,p.recoveryCode);showAccount(true)}catch(e){msg(e.message);setBusy(form,false)}};
 body.querySelector("#restore-profile").onsubmit=async e=>{e.preventDefault();if(window.LHPProgress?.isActive()){msg("Hãy nộp hoặc rời bài đang làm trước khi khôi phục hồ sơ.");return;}let form=e.currentTarget,token=String(new FormData(form).get("code")).trim();setBusy(form,true);msg("");try{const p=await request("/api/me",{token});state={token,nickname:p.nickname,score:p.score,solved:p.solved||[],pending:{}};updateProfile(p,token);showAccount(false)}catch(e){msg(e.message);setBusy(form,false)}};
}
async function showBoard(){open("board");body.innerHTML='<p class="muted">Đang tải bảng xếp hạng…</p>';try{
 const data=await request("/api/leaderboard");if(modalKind!=="board"||!modal.open)return;body.innerHTML=`<p class="muted">Mỗi câu đúng lần đầu được 1 điểm. Xếp hạng theo tổng số câu đúng khác nhau; đồng điểm đồng hạng.</p>${state.nickname?`<div class="rank-profile"><div><span class="eyebrow">ĐIỂM CỦA BẠN</span><br><strong>${esc(state.nickname)}</strong></div><div class="points">${state.score}</div></div>`:'<button id="join-board" class="primary">Tham gia bằng biệt danh</button>'}<div class="rank-table">${data.players.length?data.players.map(p=>`<div class="rank-row ${p.rank<=3?"top-three":""} ${p.nickname===state.nickname?"mine":""}"><span class="pos">#${p.rank}</span><b>${esc(p.nickname)}</b><em>${p.score} đ</em></div>`).join(""):'<div class="notice">Chưa có người chơi nào. Hãy là người đầu tiên!</div>'}</div><button id="refresh-board" class="secondary">Làm mới</button><p class="warning">Bảng xếp hạng vui để ôn tập. Mã nguồn và đáp án công khai, không phù hợp để tổ chức thi chính thức.</p><a class="admin-link" href="${API}/admin" target="_blank" rel="noopener noreferrer">Quản trị bảng xếp hạng</a>`;body.querySelector("#join-board")?.addEventListener("click",()=>showAccount());body.querySelector("#refresh-board").onclick=showBoard;
 }catch(e){if(modalKind==="board")body.innerHTML=`<p class="rank-err">${esc(e.message)}</p><button class="secondary" id="retry-board">Thử lại</button>`,body.querySelector("#retry-board")?.addEventListener("click",showBoard)}
}
async function refresh(){if(!state.token)return;const token=state.token;try{const p=await request("/api/me",{token});if(token===state.token)updateProfile(p,token)}catch(e){if(e.status===401&&token===state.token){state={token:null,nickname:null,score:0,solved:[],pending:{}};save();renderStrip()}else throw e}}
async function sync(){if(sending||!state.token||!Object.keys(state.pending).length)return;const token=state.token;const answers=Object.entries(state.pending).map(([id,option])=>({id,option}));sending=true;try{let p=await request("/api/answers",{method:"POST",payload:{answers},token});if(token===state.token){for(let a of answers)if(state.pending[a.id]===a.option)delete state.pending[a.id];updateProfile(p,token)}}catch(e){if(e.status===401)await refresh();else throw e}finally{sending=false;if(state.token&&Object.keys(state.pending).length){clearTimeout(queueTimer);queueTimer=setTimeout(()=>sync().catch(()=>{}),5000)}}}
window.LHPScore={submit(id,option){if(!state.token||state.solved.includes(id))return;state.pending[id]=option;save();renderStrip();clearTimeout(queueTimer);queueTimer=setTimeout(()=>sync().catch(()=>{}),300)}};
window.addEventListener("online",()=>{sync().catch(()=>{});refresh().catch(()=>{})});
document.querySelector("#rank-open").onclick=showBoard;document.querySelector("#account-open").onclick=()=>showAccount();
document.querySelector("#rank-close").onclick=()=>modal.close();modal.addEventListener("close",()=>modalKind=null);
modal.addEventListener("click",e=>{if(e.target===modal)modal.close()});
if(state.token&&state.nickname)window.LHPProgress?.restore(state.nickname,state.solved);renderStrip();if(state.token)refresh().then(()=>sync()).catch(()=>{});
})();
