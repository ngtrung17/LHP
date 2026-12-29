"use strict";
const {chapters,questions}=window.QUIZ_DATA, app=document.querySelector("#app"), K="hienphap-v1", letters="ABCD", byId=Object.fromEntries(questions.map(q=>[q.id,q]));
let profileKey=K;let saved;try{saved=JSON.parse(localStorage.getItem(profileKey))||{}}catch{saved={}};saved.stats??={};saved.history??=[];saved.bags??={};let session=null, timer=null, scope="all", reviewFilter="all";
const h=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const save=()=>{try{localStorage.setItem(profileKey,JSON.stringify(saved))}catch{}};
let scopeMode="all", single="1";
const selected=new Set(), keys=Object.keys(chapters);
const pool=(ch="all")=>ch==="all"?questions:questions.filter(q=>ch.split(",").includes(String(q.chapter)));
const missed=q=>saved.stats[q.id]&&!saved.stats[q.id].correct&&q.correct!==null;
function updateScope(){
  const multi=scopeMode==="multi", all=scopeMode==="all";
  const ids=keys.filter(k=>selected.has(k));
  scope=all?"all":multi?ids.join(","):single;
  if(ids.length===keys.length&&multi)scope="all";
  const list=pool(scope), count=list.length, size=Math.min(25,count);
  const label=all?"Tất cả các chương":multi?(ids.length?"Chương "+ids.join(", "):"Hãy chọn chương để bắt đầu"):"Chương "+single;
  const get=s=>app.querySelector(s);
  app.querySelectorAll("[data-scope]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.scope===scopeMode));
  get("#single").hidden=scopeMode!=="single";
  get("#multi").hidden=!multi;
  get("#range").textContent=label+" · "+count+" câu";
  get("#quick").textContent=count?"Bắt đầu ôn "+size+" câu":"Chưa chọn chương";
  get("#quick-range").textContent=label;
  get("#fixed-section p").textContent=count?label+" · "+count+" câu · "+Math.ceil(count/25)+" đề không trùng":label;
  get("#fixed-section .badge").textContent=list.filter(q=>saved.stats[q.id]?.correct).length+"/"+count+" câu đúng lần gần nhất";
  get(".sets").innerHTML=setsMarkup();
  bindSets();
  app.querySelectorAll("[data-action]").forEach(b=>b.disabled=!count||(b.dataset.action==="missed"&&!list.some(missed)));
  get(".mode[data-action=random] p").textContent=(size||25)+" câu mỗi lượt, ưu tiên câu chưa gặp.";
  get(".mode[data-action=timed] p").textContent=(size||25)+" câu ngẫu nhiên · 20 phút · Tự nộp khi hết giờ.";
}
function bindScope(){
  const one=app.querySelector("#single");
  one.value=single;
  one.onchange=()=>{single=one.value;updateScope()};
  app.querySelectorAll("[data-scope]").forEach(b=>b.onclick=()=>{
    scopeMode=b.dataset.scope;
    updateScope();
  });
  const boxes=app.querySelectorAll("#multi input");
  boxes.forEach(box=>{
    box.checked=selected.has(box.value);
    box.onchange=()=>{
      if(box.checked)selected.add(box.value);
      else selected.delete(box.value);
      updateScope();
    };
  });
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
function setTheme(){document.documentElement.classList.toggle("dark",!!saved.dark);document.querySelector("#theme").innerHTML=saved.dark?"☾ <span>Giao diện</span>":"☀ <span>Giao diện</span>"}
document.querySelector("#theme").onclick=()=>{saved.dark=!saved.dark;save();setTheme()};setTheme();
document.querySelector("#home").onclick=()=>{if(session&&!session.done&&!confirm("Rời bài hiện tại? Tiến độ bài này sẽ không được lưu."))return; home()};
function home(){clearInterval(timer);session=null;let learned=Object.keys(saved.stats).length,best=saved.history.length?Math.max(...saved.history.map(x=>x.pct||0)):0;const n=questions.length;app.innerHTML=`<section class="hero glass"><div><div class="eyebrow">Luật Hiến pháp Việt Nam</div><h1>Học chắc.<br>Thi tự tin.</h1><p class="muted">Ngân hàng câu hỏi từ tài liệu ôn tập của bạn. Luyện từng đề, đảo câu ngẫu nhiên và theo dõi tiến độ từng ngày.</p><button id="quick" class="primary" data-action="random"></button><small id="quick-range"></small></div><div class="stats"><div class="stat"><strong>${n}</strong><span>Câu hỏi đầy đủ</span></div><div class="stat"><strong>10</strong><span>Chương</span></div><div class="stat"><strong>${learned}</strong><span>Đã trả lời</span></div><div class="stat"><strong>${best}%</strong><span>Điểm cao nhất</span></div></div></section>
<section><div class="section-head"><h2>Phạm vi ôn tập</h2></div>
<div class="picker glass">
<div role="group" aria-label="Chọn phạm vi" class="scope-buttons">
<button data-scope="all">Tất cả</button><button data-scope="single">Từng chương</button><button data-scope="multi">Chọn nhiều chương</button>
</div>
<select id="single" aria-label="Chọn một chương" hidden>${Object.entries(chapters).map(([k,v])=>`<option value="${k}">Chương ${k}: ${h(v)}</option>`).join("")}</select>
<div id="multi" hidden>
<div class="chaptergrid">${Object.entries(chapters).map(([k,v])=>`<label><input type="checkbox" value="${k}"><span><strong>Chương ${k} · ${pool(k).length} câu</strong><br>${h(v)}</span></label>`).join("")}</div>
<button id="clear" class="chip">Bỏ chọn tất cả</button></div>
<div id="range" role="status"></div></div>
<div class="section-head"><h2>Chế độ ôn tập</h2></div>
<div class="modegrid">
<button class="mode glass" data-action="fixed"><span class="icon">▦</span><h3>Đề cố định</h3><p>Mỗi đề tối đa 25 câu, không trùng nhau.</p><span class="go">Chọn đề</span></button>
<button class="mode glass" data-action="random"><span class="icon">⤨</span><h3>Đảo ngẫu nhiên</h3><p>25 câu mới mỗi lượt; ưu tiên không lặp cho đến hết kho.</p><span class="go">Tạo đề mới</span></button>
<button class="mode glass" data-action="timed"><span class="icon">◷</span><h3>Thi thử</h3><p>25 câu ngẫu nhiên · 20 phút · Nộp tự động khi hết giờ.</p><span class="go">Vào phòng thi</span></button>
<button class="mode glass" data-action="all"><span class="icon">▤</span><h3>Ôn toàn bộ</h3><p>Xem lần lượt các câu trong phạm vi đã chọn và kiểm tra đáp án.</p><span class="go">Ôn tập đầy đủ</span></button></div></section>
<section id="fixed-section"><div class="section-head"><div><h2>Đề cố định</h2><p class="muted"></p></div><span class="badge"></span></div><div class="sets"></div></section>
<section><div class="section-head"><div><h2>Ôn theo chương</h2><p class="muted">Mở nhanh một chương riêng, độc lập với phạm vi đã chọn.</p></div></div><div class="chaptergrid">${Object.entries(chapters).map(([k,v])=>`<button class="chapter glass" data-ch="${k}"><div class="num">${k}</div><div><span>${h(v)}</span><small>${pool(k).length} câu hỏi</small></div></button>`).join("")}</div></section>
<section class="section-head"><div><h2>Ôn lỗi sai</h2><p class="muted">Làm lại các câu sai lần gần nhất trong phạm vi đã chọn.</p></div><button class="secondary" data-action="missed" ${Object.values(saved.stats).some(x=>!x.correct)?"":"disabled"}>Ôn câu sai</button></section>
<div class="notice glass">Nguồn: file câu hỏi Luật Hiến pháp bản sửa 10/2025. Bỏ qua 18 số thứ tự trống; giữ nguyên thứ tự phương án để không sai các lựa chọn kiểu “Cả A, B và C”. 1 câu chưa có đáp án không tính điểm; 1 câu bổ sung đáp án từ Điều 120 Hiến pháp 2013. Đây là công cụ ôn tập theo tài liệu, không phải bản xác nhận pháp luật hiện hành.</div>`;
bindScope();
app.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>{let a=b.dataset.action;if(a==="fixed"){document.querySelector("#fixed-section").scrollIntoView({behavior:"smooth"});return}if(a==="missed"){let ids=pool(scope).filter(missed).map(q=>q.id);if(ids.length)start(ids,"Ôn lỗi sai","practice");return}let p=pool(scope);if(!p.length)return; if(a==="all")start(p.map(q=>q.id),"Ôn toàn bộ","practice");else start(draw(scope,25),a==="timed"?"Thi thử · 20 phút":"Đảo ngẫu nhiên",a==="timed"?"exam":"practice")});app.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>start(pool(b.dataset.ch).map(q=>q.id),"Chương "+b.dataset.ch,"practice"));window.scrollTo(0,0)}
function setsMarkup(){let p=pool(scope);return Array.from({length:Math.ceil(p.length/25)},(_,i)=>{let g=p.slice(i*25,i*25+25),n=g.filter(q=>saved.stats[q.id]?.correct).length;return `<button class="set glass" data-set="${i}"><strong>Đề ${String(i+1).padStart(2,"0")}</strong><small>${g.length} câu · ${n} đúng</small><div class="mini"><i style="width:${100*n/g.length}%"></i></div></button>`}).join("")}
function bindSets(){app.querySelectorAll("[data-set]").forEach(b=>b.onclick=()=>{let i=+b.dataset.set;start(pool(scope).slice(i*25,i*25+25).map(q=>q.id),"Đề "+String(i+1).padStart(2,"0"),"practice")})}
function start(ids,title,mode){clearInterval(timer);session={ids,title,mode,at:0,answers:{},locked:{},flags:{},start:Date.now(),deadline:mode==="exam"?Date.now()+20*60*1000:null,done:false};render();if(mode==="exam"){timer=setInterval(tick,250);tick()}window.scrollTo(0,0)}
function tick(){if(!session||session.done||!session.deadline)return;let ms=Math.max(0,session.deadline-Date.now()),s=Math.ceil(ms/1000),el=document.querySelector(".timer");if(el){el.textContent=`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;el.classList.toggle("urgent",s<120)}if(ms<=0)finish(true)}
function render(){const s=session,q=byId[s.ids[s.at]],ans=s.answers[q.id],locked=s.locked[q.id],done=Object.keys(s.answers).length,practice=s.mode==="practice";app.innerHTML=`<div class="quiz-head"><div><div class="meta">${h(s.title)}</div><h2>Câu ${s.at+1} / ${s.ids.length}</h2></div><div class="group">${s.deadline?'<span class="timer" aria-label="Thời gian còn lại">20:00</span>':`<span class="badge">${done} đã trả lời</span>`}</div></div><div class="bar"><i style="width:${100*done/s.ids.length}%"></i></div>
<div class="quiz-grid"><article class="card glass"><div class="filter"><span class="badge">Chương ${q.chapter} · Câu gốc ${q.number}</span><button class="chip" id="flag">${s.flags[q.id]?"★ Đã đánh dấu":"☆ Đánh dấu"}</button></div><h2 class="question">${h(q.text)}</h2>
<div role="group" aria-label="Chọn đáp án">${q.options.map((v,i)=>`<button class="opt ${ans===i?"chosen":""} ${locked&&q.correct===i?"correct":""} ${locked&&ans===i&&q.correct!==null&&q.correct!==i?"wrong":""}" data-option="${i}" aria-pressed="${ans===i}" ${locked?"disabled":""}><span class="letter">${letters[i]}</span><span class="otext">${h(v)}</span>${locked&&q.correct===i?'<span class="mark">✓</span>':""}</button>`).join("")}</div>
${locked?`<div class="feedback">${q.correct===null?"Câu này chưa có đáp án, không tính điểm.":ans===q.correct?"✓ Chính xác!":`Đáp án đúng: ${letters[q.correct]}. ${h(q.options[q.correct])}`}${q.note?`<br>${h(q.note)}${q.source?` <a href="${h(q.source)}" target="_blank" rel="noopener">Xem nguồn</a>`:""}`:""}</div>`:""}
<div class="actions"><button class="secondary" id="prev" ${s.at===0?"disabled":""}>Câu trước</button><div class="group">${practice&&!locked?`<button class="secondary" id="check" ${ans===undefined?"disabled":""}>Kiểm tra</button>`:""}<button class="primary" id="next">${s.at===s.ids.length-1?"Nộp bài":"Câu tiếp"}</button></div></div>
</article><aside class="panel glass"><h3>Danh sách câu hỏi</h3><p class="muted" style="font-size:13px">${done} đã làm · ${Object.keys(s.flags).length} đánh dấu</p><div class="qnav">${s.ids.map((id,i)=>`<button class="${i===s.at?"current":""} ${s.answers[id]!==undefined?"answered":""} ${s.flags[id]?"flagged":""}" data-at="${i}" aria-label="Câu ${i+1}">${i+1}</button>`).join("")}</div><button id="submit" class="secondary" style="width:100%;margin-top:15px">Nộp bài</button><p class="muted" style="font-size:12px;margin:12px 0 0">Phím 1–4 chọn đáp án; mũi tên chuyển câu.</p></aside></div>`;
app.querySelectorAll("[data-option]").forEach(b=>b.onclick=()=>choose(+b.dataset.option));document.querySelector("#flag").onclick=()=>{if(s.flags[q.id])delete s.flags[q.id];else s.flags[q.id]=true;render()};document.querySelector("#prev").onclick=()=>move(-1);document.querySelector("#next").onclick=()=>s.at===s.ids.length-1?submit():move(1);document.querySelector("#check")?.addEventListener("click",()=>{if(s.answers[q.id]!==undefined){s.locked[q.id]=true;record(q,s.answers[q.id]);render()}});document.querySelector("#submit").onclick=submit;app.querySelectorAll("[data-at]").forEach(b=>b.onclick=()=>{s.at=+b.dataset.at;render();window.scrollTo(0,0)});if(s.deadline)tick()}
function choose(i){if(!session||session.done)return;let q=byId[session.ids[session.at]];if(session.locked[q.id])return;session.answers[q.id]=i;render()}
function move(d){if(!session||session.done)return;let next=session.at+d;if(next<0||next>=session.ids.length)return;session.at=next;render();window.scrollTo(0,0)}
function record(q,a){if(a===undefined||q.correct===null)return;let last=saved.stats[q.id]||{tries:0};saved.stats[q.id]={correct:a===q.correct,tries:last.tries+1};save();if(a===q.correct)window.LHPScore?.submit(q.id,a)}
function submit(){let unanswered=session.ids.length-Object.keys(session.answers).length;if(unanswered&&!confirm(`Còn ${unanswered} câu chưa trả lời. Nộp bài ngay?`))return;finish(false)}
function finish(auto){let s=session;if(!s||s.done)return;s.done=true;clearInterval(timer);let scoreable=s.ids.filter(id=>byId[id].correct!==null),correct=scoreable.filter(id=>s.answers[id]===byId[id].correct).length,wrong=scoreable.filter(id=>s.answers[id]!==undefined&&s.answers[id]!==byId[id].correct).length,unanswered=scoreable.length-correct-wrong,pct=Math.round(correct/Math.max(scoreable.length,1)*100);for(let id of s.ids)if(!s.locked[id])record(byId[id],s.answers[id]);saved.history.push({title:s.title,pct,date:Date.now(),count:s.ids.length});saved.history=saved.history.slice(-100);save();s.result={correct,wrong,unanswered,pct,total:scoreable.length};reviewFilter="all";results(auto)}
function results(auto){let s=session,r=s.result;app.innerHTML=`<div class="summary glass"><div class="eyebrow">${auto?"Hết giờ · Đã nộp bài":"Hoàn thành bài ôn"}</div><h2>${h(s.title)}</h2><div class="score">${r.pct}%<small>${r.correct}/${r.total} câu</small></div><p class="muted">Điểm quy đổi: ${(r.correct/Math.max(r.total,1)*10).toFixed(2)}/10${s.ids.length!==r.total?" · 1 câu chưa có đáp án không chấm":""}</p><div class="resultgrid"><div class="stat"><strong style="color:var(--green)">${r.correct}</strong><span>Đúng</span></div><div class="stat"><strong style="color:var(--red)">${r.wrong}</strong><span>Sai</span></div><div class="stat"><strong>${r.unanswered}</strong><span>Bỏ trống</span></div></div><div class="filter" style="justify-content:center"><button class="primary" id="retry">Làm lại đề</button><button class="secondary" id="wrong" ${r.wrong+r.unanswered?"":"disabled"}>Ôn câu sai / bỏ trống</button><button class="secondary" id="back">Trang chủ</button></div></div><div class="section-head"><div><h2>Xem lại đáp án</h2><p class="muted">Bấm từng câu để xem phương án.</p></div><select id="reviewFilter"><option value="all">Tất cả</option><option value="wrong">Sai / bỏ trống</option><option value="correct">Đúng</option></select></div><div id="reviews"></div>`;
document.querySelector("#retry").onclick=()=>start([...s.ids],s.title,s.mode);document.querySelector("#wrong").onclick=()=>start(s.ids.filter(id=>byId[id].correct!==null&&s.answers[id]!==byId[id].correct),"Ôn câu sai","practice");document.querySelector("#back").onclick=home;document.querySelector("#reviewFilter").onchange=e=>{reviewFilter=e.target.value;showReviews()};showReviews();window.scrollTo(0,0)}
function showReviews(){let s=session;document.querySelector("#reviews").innerHTML=s.ids.map((id,i)=>{let q=byId[id],a=s.answers[id],correct=q.correct!==null&&a===q.correct;if(reviewFilter==="wrong"&&(correct||q.correct===null)||reviewFilter==="correct"&&!correct)return"";return `<details class="review glass"><summary><span class="${correct?"good":q.correct===null?"muted":"bad"}">${correct?"✓":q.correct===null?"?":a===undefined?"○":"✕"}</span> Câu ${i+1} · ${h(q.text)}</summary><p class="muted">Chương ${q.chapter}, câu gốc ${q.number}</p><p>Bạn chọn: ${a===undefined?"Chưa trả lời":letters[a]+". "+h(q.options[a])}</p><p class="good">${q.correct===null?"Chưa có đáp án":'Đáp án: '+letters[q.correct]+". "+h(q.options[q.correct])}</p>${q.note?`<p class="muted">${h(q.note)}</p>`:""}</details>`}).join("")||'<p class="notice">Không có câu nào trong nhóm này.</p>'}
document.addEventListener("keydown",e=>{if(!session||session.done||["INPUT","TEXTAREA","SELECT","BUTTON"].includes(document.activeElement?.tagName))return;if(["1","2","3","4"].includes(e.key))choose(+e.key-1);if(e.key==="ArrowRight")move(1);if(e.key==="ArrowLeft")move(-1)});
window.LHPProgress={
 isActive(){return !!session&&!session.done},
 restore(nickname,solved=[]){
  const next=nickname?K+":profile:"+nickname:K;let changed=false;
  if(next!==profileKey){let dark=saved.dark;save();profileKey=next;try{saved=JSON.parse(localStorage.getItem(profileKey))||{}}catch{saved={}}saved.stats??={};saved.history??=[];saved.bags??={};saved.dark=dark;changed=true;}
  for(const id of solved)if(byId[id]&&!saved.stats[id]){saved.stats[id]={correct:true,tries:1};changed=true;}
  if(changed){save();if(!session)home();}
 }};
home();
