"use strict";
const {chapters,questions}=window.QUIZ_DATA, app=document.querySelector("#app"), K="hienphap-v1", letters="ABCD", byId=Object.fromEntries(questions.map(q=>[q.id,q]));
let profileKey=K;let saved;try{saved=JSON.parse(localStorage.getItem(profileKey))||{}}catch{saved={}};saved.stats??={};saved.history??=[];saved.bags??={};let session=null, timer=null, scope="all", reviewFilter="all";
const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const save=()=>{try{localStorage.setItem(profileKey,JSON.stringify(saved))}catch{}};
const selected=new Set(), keys=Object.keys(chapters);
const pool=(ch="all")=>ch==="all"?questions:questions.filter(q=>ch.split(",").includes(String(q.chapter)));
const missed=q=>saved.stats[q.id]&&!saved.stats[q.id].correct&&q.correct!==null;
function updateScope(){
  const ids=keys.filter(k=>selected.has(k));
  const all=ids.length===keys.length;
  scope=all?"all":ids.join(",");
  const list=pool(scope), count=list.length, size=Math.min(25,count);
  const label=all?"Tất cả 10 chương":ids.length?"Chương "+ids.join(", "):"Chọn ít nhất một chương";
  const get=s=>app.querySelector(s);
  get("#pick-all").disabled=all;
  get("#clear").disabled=!ids.length;
  get("#range").textContent=ids.length?label+" · "+count+" câu":label;
  get("#mistakes").textContent=list.filter(missed).length+" câu sai trong phạm vi này";
  get("#fixed-section").hidden=true;
  get("#fixed-section p").textContent=count?label+" · "+count+" câu · "+Math.ceil(count/25)+" đề không trùng":label;
  get("#fixed-section .badge").textContent=list.filter(q=>saved.stats[q.id]?.correct).length+"/"+count+" câu đúng lần gần nhất";
  get(".sets").innerHTML=setsMarkup();
  bindSets();
  app.querySelectorAll("[data-action]").forEach(b=>b.disabled=!count||(b.dataset.action==="missed"&&!list.some(missed)));
  get(".mode[data-action=random] p").textContent=(size||25)+" câu mỗi lượt, ưu tiên câu chưa gặp.";
  get(".mode[data-action=timed] p").textContent=(size||25)+" câu ngẫu nhiên · 20 phút · Tự nộp khi hết giờ.";
}
function bindScope(){
  const boxes=app.querySelectorAll("#multi input");
  boxes.forEach(box=>{
    box.checked=selected.has(box.value);
    box.onchange=()=>{
      if(box.checked)selected.add(box.value);
      else selected.delete(box.value);
      updateScope();
    };
  });
  app.querySelector("#pick-all").onclick=()=>{
    boxes.forEach(box=>{box.checked=true;selected.add(box.value)});
    updateScope();
  };
  app.querySelector("#clear").onclick=()=>{
    selected.clear();
    boxes.forEach(box=>box.checked=false);
    updateScope();
  };
  updateScope();
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function draw(ch,n){let ids=pool(ch).map(q=>q.id), key=String(ch), valid=new Set(ids);let bag=(saved.bags[key]||[]).filter(x=>valid.has(x)), out=[];if(!bag.length)bag=shuffle(ids);while(out.length<Math.min(n,ids.length)){if(!bag.length)bag=shuffle(ids.filter(x=>!out.includes(x)));const id=bag.shift();if(!out.includes(id))out.push(id)}saved.bags[key]=bag;save();return out}
function toast(s){const el=document.querySelector("#toast");el.textContent=s;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),2400)}
const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,"0");
const lessons=window.LESSONS;
function setTheme(){
 document.documentElement.classList.toggle("dark",!!saved.dark);
 $("#theme").textContent=saved.dark?"☀":"◐";
}
$("#theme").onclick=()=>{saved.dark=!saved.dark;save();setTheme()};setTheme();
function page(name){
 clearInterval(timer);session=null;
 document.body.dataset.view=name;
 document.querySelectorAll("[data-page]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.page===name+""));
 window.scrollTo(0,0);
}
function leave(fn){
 if(!session||session.done||confirm("Rời bài đang làm? Các câu chưa kiểm tra sẽ không được lưu."))fn();
}
$("#home").onclick=()=>leave(home);
document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>leave(b.dataset.page==="study"?study:practice));
function palace(){
 const column=x=>`<g transform="translate(${x} 0)"><path d="M0 104H41V121H0Z M3 123H38L41 235H0Z M-3 237H44V248H-3Z"/>${[7,15,23,31].map(i=>`<path d="M${i} 128v102" stroke="#20457b" stroke-width="3"/>`).join("")}</g>`;
 return `<svg class="palace" aria-hidden="true" viewBox="0 0 400 300"><g fill="#f8fcff" stroke="#102847" stroke-width="3" stroke-linejoin="round"><path fill="#102847" d="M22 82 200 10 383 83 383 280H22Z"/><path d="M8 77 189 4 372 77Z M18 81H361V101H18Z"/><path fill="#80bbec" d="M52 68 189 15 328 68Z"/><circle cx="190" cy="46" r="15" fill="#ffb95d"/>${[29,85,141,197,253,309].map(column).join("")}<path d="M21 249H358V261H21Z M10 262H369V275H10Z M0 276H380V290H0Z"/></g></svg>`;
}
function home(){
 page("home");
 const done=questions.filter(q=>saved.stats[q.id]).length,last=saved.lastRead||1;
 app.innerHTML=`<div class="board enter">
 <section class="poster"><div><div class="kicker"><i></i> Góc học tập &nbsp; / &nbsp; Việt Nam</div>
 <h1>Luật<br>Hiến pháp<span>.</span></h1>
 <button class="solid" id="resume">${saved.lastRead?"Đọc tiếp":"Bắt đầu"} chương ${pad(last)} <b><svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></b></button></div>
 <div class="art">${palace()}</div></section>
 <section class="progress glass"><div class="kicker">Tiến độ cá nhân</div><div class="dial" style="--pct:${100*done/questions.length}%"><strong>${Math.round(done/questions.length*100)}%</strong></div><div><b>${done} / ${questions.length}</b> câu đã làm</div></section>
 <button class="tile study" id="learn"><span class="kicker">01 &nbsp; / &nbsp; 10 chương</span><strong>Lý thuyết</strong><span>Bài học và sơ đồ tư duy</span><b><svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></b></button>
 <button class="tile practice" id="train"><span class="kicker">02 &nbsp; / &nbsp; 593 câu</span><strong>Ôn tập</strong><span>Tự chọn chương và luyện đề</span><b><svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></b></button>
 <section class="best glass"><span class="kicker">Điểm cao nhất</span><strong>${saved.history.length?Math.max(...saved.history.map(x=>x.pct||0))+"%":"–"}</strong><span>${saved.history.length?"Trong "+saved.history.length+" bài gần nhất":"Chưa có bài đã nộp"}</span></section></div>`;
 $("#learn").onclick=study;$("#train").onclick=practice;$("#resume").onclick=()=>read(last);
}
function study(){
 page("study");
 app.innerHTML=`<div class="enter"><div class="kicker">10 chương &nbsp; / &nbsp; 10 sơ đồ</div><h1>Lý thuyết</h1>
 <div class="catalog">${lessons.map((l,i)=>`<button class="glass" data-read="${i+1}"><b>${pad(i+1)}</b><div>${chapters[i+1]}<small>${l.topics.length} mục · ${saved.lastRead===i+1?"Đọc gần đây":"Sơ đồ tư duy"}</small></div><span><svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span></button>`).join("")}</div></div>`;
 app.querySelectorAll("[data-read]").forEach(b=>b.onclick=()=>read(+b.dataset.read));
}
function mindMap(n,title,topics,branches){
 const half=Math.ceil(topics.length/2);
 const nodes=topics.map(([,label],i)=>`<div class="branch tone${i}">
  <button class="fork" aria-expanded="true" aria-controls="leaves${i}">${label}</button>
  <ul id="leaves${i}">${branches[i].leaves.map(text=>`<li><a href="#t${i}">${text}</a></li>`).join("")}</ul>
 </div>`);
 return `<section id="map" class="glass">
 <div class="row"><h2>Sơ đồ tư duy</h2><button class="chip" id="fold">Thu gọn</button></div>
 <small>Chạm vào nhánh chính để thu mở, chạm vào ý nhỏ để xem lại bài.</small>
 <div class="tree"><h3><small>Chương ${pad(n)}</small>${title}</h3>
 <div class="limbs left">${nodes.slice(0,half).join("")}</div>
 <div class="limbs right">${nodes.slice(half).join("")}</div></div></section>`;
}
function read(n){
 page("study");saved.lastRead=n;save();
 const {title,topics,ask,answer}=lessons[n-1];
 const branches=window.BRANCHES[n-1];
 const refs=["hp",n,...(n===10?["vks"]:[])].map(k=>window.REFERENCES[k]).filter(Boolean);
 app.innerHTML=`<div class="reader enter"><div class="row"><button id="contents" class="chip">← Mục lục</button><a href="#map">Sơ đồ tư duy ↓</a></div>
 <header class="lesson"><div class="kicker">Chương ${pad(n)} &nbsp; / &nbsp; 10</div><h1>${chapters[n]}</h1></header>
 <div class="reading"><aside><div class="kicker">Trong chương</div>${topics.map((t,i)=>`<a href="#t${i}">${pad(i+1)} &nbsp; ${t[1]}</a>`).join("")}</aside>
 <div>${topics.map(([src,label,terms,body],i)=>`<section class="topic" id="t${i}"><small>${/^\d/.test(src)?"Slide ":""}${src}</small><h2>${label}</h2><p>${body}</p><div class="insight"><b>${branches[i].extra.match(/^(Ví dụ|Giả định|Với 500)/)?"Ví dụ":"Ghi nhớ"}</b> ${branches[i].extra.replace(/^Ví dụ, /,"").replace(/^./,c=>c.toUpperCase())}</div></section>`).join("")}
 <details class="case"><summary><small>Tự kiểm tra</small>${ask}</summary><p>${answer}</p></details>
 <p class="refs">Đọc thêm · ${refs.map(([name,url])=>`<a target="_blank" rel="noopener" href="${url}">${name} <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></a>`).join(" · ")}</p></div></div>
 ${mindMap(n,title,topics,branches)}
 <div class="row end"><button id="drill" class="solid">Ôn chương ${pad(n)} <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button><button id="onward" class="secondary">${n===10?"Mục lục":"Chương "+pad(n+1)+" →"}</button></div></div>`;
 const forks=[...app.querySelectorAll(".fork")];
 function expand(b,on){
   b.setAttribute("aria-expanded",String(on));b.nextElementSibling.hidden=!on;
   $("#fold").textContent=forks.some(f=>f.nextElementSibling.hidden)?"Mở tất cả":"Thu gọn";
 }
 forks.forEach(b=>b.onclick=()=>{
   const y=b.getBoundingClientRect().top;
   expand(b,b.nextElementSibling.hidden);
   window.scrollBy(0,b.getBoundingClientRect().top-y);
 });
 $("#fold").onclick=()=>{const on=forks.some(f=>f.nextElementSibling.hidden);forks.forEach(f=>expand(f,on))};
 $("#contents").onclick=study;
 $("#onward").onclick=()=>n===10?study():read(n+1);
 $("#drill").onclick=()=>{selected.clear();selected.add(String(n));practice()};
 app.querySelectorAll('a[href^="#"]').forEach(a=>a.onclick=e=>{e.preventDefault();$(a.hash).scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})});
}

function practice(){
 page("practice");
 app.innerHTML=`<div class="enter"><div class="kicker">Ngân hàng &nbsp; / &nbsp; 593 câu</div><h1>Ôn tập</h1>
<section><div class="picker glass">
<div class="row pick-head"><h2>Tự chọn</h2><div class="group"><button id="pick-all" class="primary">Chọn tất cả</button><button id="clear" class="chip">Bỏ chọn</button></div></div>
<div id="multi">
<div class="chaptergrid">${Object.entries(chapters).map(([k,v])=>`<label><input type="checkbox" value="${k}"><span><strong>Chương ${k} · ${pool(k).length} câu</strong><br>${h(v)}</span></label>`).join("")}</div>
</div>
<div id="range" role="status"></div></div>
<div class="section-head"><h2>Chế độ ôn tập</h2></div>
<div class="modegrid">
<button class="mode glass" data-action="random"><small>01 &nbsp; / &nbsp; Luyện nhanh</small><h3>Ngẫu nhiên <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></h3><p></p></button>
<button class="mode glass" data-action="timed"><small>02 &nbsp; / &nbsp; Tính giờ</small><h3>Thi thử <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></h3><p></p></button>
<button class="mode glass" data-action="fixed"><small>03 &nbsp; / &nbsp; Theo đề</small><h3>Đề cố định ↓</h3><p>Mỗi đề tối đa 25 câu, không trùng nhau.</p></button>
<button class="mode glass" data-action="all"><small>04 &nbsp; / &nbsp; Theo thứ tự</small><h3>Ôn toàn bộ <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></h3><p>Làm lần lượt các câu trong phạm vi đã chọn.</p></button></div></section>
<section id="fixed-section" hidden><h2>Chọn đề</h2><p></p><span class="badge"></span><div class="sets"></div></section>
<div class="row end"><button class="secondary" data-action="missed">Ôn câu sai</button><small id="mistakes"></small></div>
<details class="notice"><summary>Nguồn và cách tính điểm</summary><p>Bộ câu hỏi tháng 10/2025, có hiệu đính. Phần học tóm lược bài giảng của ThS. Bùi Huy Tùng theo mốc luật của học phần. Các câu lịch sử được hiểu theo thời điểm nêu trong đề. Xem ghi chú sau khi kiểm tra hoặc nộp bài.</p><p>Điểm bài làm tính trên toàn bộ câu. Bảng xếp hạng giữ 592 câu gốc có đáp án, mỗi câu đúng được cộng một lần. Câu 72 chương 10 chỉ tính trong bài làm.</p></details></div>`;
 bindScope();
 app.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>{
  const a=b.dataset.action,p=pool(scope);
  if(!p.length)return;
  if(a==="fixed"){
    const panel=$("#fixed-section");panel.hidden=!panel.hidden;
    if(!panel.hidden)panel.scrollIntoView({block:"nearest"});
    return;
  }
  if(a==="missed")return start(p.filter(missed).map(q=>q.id),"Ôn câu sai","practice");
  if(a==="all")return start(p.map(q=>q.id),"Ôn toàn bộ","practice");
  start(draw(scope,25),a==="timed"?"Thi thử":"Ngẫu nhiên",a==="timed"?"exam":"practice");
 });
}
function setsMarkup(){let p=pool(scope);return Array.from({length:Math.ceil(p.length/25)},(_,i)=>{let g=p.slice(i*25,i*25+25),n=g.filter(q=>saved.stats[q.id]?.correct).length;return `<button class="set glass" data-set="${i}"><strong>Đề ${String(i+1).padStart(2,"0")}</strong><small>${g.length} câu · ${n} đúng</small><div class="mini"><i style="width:${100*n/g.length}%"></i></div></button>`}).join("")}
function bindSets(){app.querySelectorAll("[data-set]").forEach(b=>b.onclick=()=>{let i=+b.dataset.set;start(pool(scope).slice(i*25,i*25+25).map(q=>q.id),"Đề "+String(i+1).padStart(2,"0"),"practice")})}
function start(ids,title,mode){if(!ids.length)return;document.body.dataset.view="quiz";clearInterval(timer);session={ids,title,mode,at:0,answers:{},locked:{},flags:{},start:Date.now(),deadline:mode==="exam"?Date.now()+20*60*1000:null,done:false};render();if(mode==="exam"){timer=setInterval(tick,250);tick()}window.scrollTo(0,0)}
function tick(){if(!session||session.done||!session.deadline)return;let ms=Math.max(0,session.deadline-Date.now()),s=Math.ceil(ms/1000),el=document.querySelector(".timer");if(el){el.textContent=`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;el.classList.toggle("urgent",s<120)}if(ms<=0)finish(true)}
function render(){
 const old=$(".card"),same=old?.dataset.id===session.ids[session.at],y=same?old.scrollTop:0;
 const s=session,q=byId[s.ids[s.at]],ans=s.answers[q.id],locked=s.locked[q.id],done=Object.keys(s.answers).length,isPractice=s.mode==="practice";app.innerHTML=`<div class="quiz-head"><button id="exit" class="chip" aria-label="Thoát bài">×</button><div><div class="meta">${h(s.title)}</div><h2>Câu ${s.at+1} / ${s.ids.length}</h2></div><div class="group"><button class="chip" id="list">Số câu & nộp</button>${s.deadline?'<span class="timer" aria-label="Thời gian còn lại">20:00</span>':`<span class="badge">${done} đã trả lời</span>`}</div></div><div class="bar"><i style="width:${100*done/s.ids.length}%"></i></div>
<div class="quiz-grid"><article class="card glass ${same?"":"arrive"}" data-id="${q.id}"><div class="filter"><span class="badge">Chương ${q.chapter} · Câu ${q.number}</span><button class="chip" id="flag">${s.flags[q.id]?"★ Đã đánh dấu":"☆ Đánh dấu"}</button></div><h2 class="question" tabindex="-1">${h(q.text)}</h2>
<div role="group" aria-label="Chọn đáp án">${q.options.map((v,i)=>`<button class="opt ${ans===i?"chosen":""} ${locked&&q.correct===i?"correct":""} ${locked&&ans===i&&q.correct!==null&&q.correct!==i?"wrong":""}" data-option="${i}" aria-pressed="${ans===i}" ${locked?"disabled":""}><span class="letter">${letters[i]}</span><span class="otext">${h(v)}</span>${locked&&q.correct===i?'<span class="mark">✓</span>':""}</button>`).join("")}</div>
${locked?`<div class="feedback">${q.correct===null?"Câu này chưa có đáp án, không tính điểm.":ans===q.correct?"✓ Chính xác!":`Đáp án đúng: ${letters[q.correct]}. ${h(q.options[q.correct])}`}${q.note?`<br>${h(q.note)}${q.source?` <a href="${h(q.source)}" target="_blank" rel="noopener">Xem nguồn</a>`:""}`:""}</div>`:""}
</article><div class="actions"><button class="secondary" id="prev" ${s.at===0?"disabled":""}>Câu trước</button><div class="group">${isPractice&&!locked?`<button class="secondary" id="check" ${ans===undefined?"disabled":""}>Kiểm tra</button>`:""}<button class="primary" id="next">${s.at===s.ids.length-1?"Nộp bài":"Câu tiếp"}</button></div></div>
<aside class="panel glass"><button id="close-list" class="chip">Đóng</button><h3>Danh sách câu hỏi</h3><p class="muted" style="font-size:13px">${done} đã làm · ${Object.keys(s.flags).length} đánh dấu</p><div class="qnav">${s.ids.map((id,i)=>`<button class="${i===s.at?"current":""} ${s.answers[id]!==undefined?"answered":""} ${s.flags[id]?"flagged":""}" data-at="${i}" aria-label="Câu ${i+1}">${i+1}</button>`).join("")}</div><button id="submit" class="secondary" style="width:100%;margin-top:15px">Nộp bài</button><p class="muted" style="font-size:12px;margin:12px 0 0">Phím 1–4 chọn đáp án; mũi tên chuyển câu.</p></aside></div>`;
app.querySelectorAll("[data-option]").forEach(b=>b.onclick=()=>choose(+b.dataset.option));document.querySelector("#flag").onclick=()=>{if(s.flags[q.id])delete s.flags[q.id];else s.flags[q.id]=true;render()};document.querySelector("#prev").onclick=()=>move(-1);document.querySelector("#next").onclick=()=>s.at===s.ids.length-1?submit():move(1);document.querySelector("#check")?.addEventListener("click",()=>{if(s.answers[q.id]!==undefined){s.locked[q.id]=true;record(q,s.answers[q.id]);render();$(".feedback").scrollIntoView({block:"nearest"})}});document.querySelector("#submit").onclick=submit;app.querySelectorAll("[data-at]").forEach(b=>b.onclick=()=>{s.at=+b.dataset.at;render()});
 const card=$(".card");card.scrollTop=y;if(innerWidth>860)$(".current").scrollIntoView({block:"nearest"});
 if(!same)$(".question").focus({preventScroll:true});
 $("#exit").onclick=()=>leave(practice);
 $("#list").onclick=()=>{$(".panel").classList.add("show");$("#close-list").focus();$(".current").scrollIntoView({block:"nearest"})};
 $("#close-list").onclick=()=>{$(".panel").classList.remove("show");$("#list").focus()};
 if(s.deadline)tick()}
function choose(i){if(!session||session.done)return;let q=byId[session.ids[session.at]];if(session.locked[q.id])return;session.answers[q.id]=i;render()}
function move(d){if(!session||session.done)return;let next=session.at+d;if(next<0||next>=session.ids.length)return;session.at=next;render()}
function record(q,a){if(a===undefined||q.correct===null)return;let last=saved.stats[q.id]||{tries:0};saved.stats[q.id]={correct:a===q.correct,tries:last.tries+1};save();if(a===q.correct&&!q.localOnly)window.LHPScore?.submit(q.id,a)}
function submit(){let unanswered=session.ids.length-Object.keys(session.answers).length;if(unanswered&&!confirm(`Còn ${unanswered} câu chưa trả lời. Nộp bài ngay?`))return;finish(false)}
function finish(auto){let s=session;if(!s||s.done)return;s.done=true;clearInterval(timer);let scoreable=s.ids.filter(id=>byId[id].correct!==null),correct=scoreable.filter(id=>s.answers[id]===byId[id].correct).length,wrong=scoreable.filter(id=>s.answers[id]!==undefined&&s.answers[id]!==byId[id].correct).length,unanswered=scoreable.length-correct-wrong,pct=Math.round(correct/Math.max(scoreable.length,1)*100);for(let id of s.ids)if(!s.locked[id])record(byId[id],s.answers[id]);saved.history.push({title:s.title,pct,date:Date.now(),count:s.ids.length});saved.history=saved.history.slice(-100);save();s.result={correct,wrong,unanswered,pct,total:scoreable.length};reviewFilter="all";results(auto)}
function results(auto){document.body.dataset.view="results";let s=session,r=s.result;app.innerHTML=`<div class="summary glass"><div class="eyebrow">${auto?"Hết giờ · Đã nộp bài":"Hoàn thành bài ôn"}</div><h2>${h(s.title)}</h2><div class="score">${r.pct}%<small>${r.correct}/${r.total} câu</small></div><p class="muted">Điểm quy đổi: ${(r.correct/Math.max(r.total,1)*10).toFixed(2)}/10${s.ids.length!==r.total?" · 1 câu chưa có đáp án không chấm":""}</p><div class="resultgrid"><div class="stat"><strong style="color:var(--green)">${r.correct}</strong><span>Đúng</span></div><div class="stat"><strong style="color:var(--red)">${r.wrong}</strong><span>Sai</span></div><div class="stat"><strong>${r.unanswered}</strong><span>Bỏ trống</span></div></div><div class="filter" style="justify-content:center"><button class="primary" id="retry">Làm lại đề</button><button class="secondary" id="wrong" ${r.wrong+r.unanswered?"":"disabled"}>Ôn câu sai / bỏ trống</button><button class="secondary" id="back">Chọn bài khác</button></div></div><div class="section-head"><div><h2>Xem lại đáp án</h2><p class="muted">Bấm từng câu để xem phương án.</p></div><select id="reviewFilter"><option value="all">Tất cả</option><option value="wrong">Sai / bỏ trống</option><option value="correct">Đúng</option></select></div><div id="reviews"></div>`;
document.querySelector("#retry").onclick=()=>start([...s.ids],s.title,s.mode);document.querySelector("#wrong").onclick=()=>start(s.ids.filter(id=>byId[id].correct!==null&&s.answers[id]!==byId[id].correct),"Ôn câu sai","practice");document.querySelector("#back").onclick=practice;document.querySelector("#reviewFilter").onchange=e=>{reviewFilter=e.target.value;showReviews()};showReviews();window.scrollTo(0,0)}
function showReviews(){let s=session;document.querySelector("#reviews").innerHTML=s.ids.map((id,i)=>{let q=byId[id],a=s.answers[id],correct=q.correct!==null&&a===q.correct;if(reviewFilter==="wrong"&&(correct||q.correct===null)||reviewFilter==="correct"&&!correct)return"";return `<details class="review glass"><summary><span class="${correct?"good":q.correct===null?"muted":"bad"}">${correct?"✓":q.correct===null?"?":a===undefined?"○":"✕"}</span> Câu ${i+1} · ${h(q.text)}</summary><p class="muted">Chương ${q.chapter}, câu gốc ${q.number}</p><p>Bạn chọn: ${a===undefined?"Chưa trả lời":letters[a]+". "+h(q.options[a])}</p><p class="good">${q.correct===null?"Chưa có đáp án":'Đáp án: '+letters[q.correct]+". "+h(q.options[q.correct])}</p>${q.note?`<p class="muted">${h(q.note)} <a href="${h(q.source)}" target="_blank" rel="noopener">Nguồn <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M5 5H19V19" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></a></p>`:""}</details>`}).join("")||'<p class="notice">Không có câu nào trong nhóm này.</p>'}
document.addEventListener("keydown",e=>{if($("dialog[open]")||$(".panel.show")||!session||session.done||["INPUT","TEXTAREA","SELECT","BUTTON"].includes(document.activeElement?.tagName))return;if(["1","2","3","4"].includes(e.key))choose(+e.key-1);if(e.key==="ArrowRight")move(1);if(e.key==="ArrowLeft")move(-1)});
window.LHPProgress={
 isActive(){return !!session&&!session.done},
 restore(nickname,solved=[]){
  const next=nickname?K+":profile:"+nickname:K;let changed=false;
  if(next!==profileKey){let dark=saved.dark;save();profileKey=next;try{saved=JSON.parse(localStorage.getItem(profileKey))||{}}catch{saved={}}saved.stats??={};saved.history??=[];saved.bags??={};saved.dark=dark;changed=true;}
  for(const id of solved)if(byId[id]&&!saved.stats[id]){saved.stats[id]={correct:true,tries:1};changed=true;}
  if(changed){save();if(!session&&document.body.dataset.view==="home")home();}
 }};
home();
