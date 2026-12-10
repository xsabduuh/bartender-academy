// app.js — Bartender Academy: التطبيق الرئيسي
let DATA = { recipes:[], lessons:[], quizzes:[], glossary:[] };
let LIB = { q:"", cat:"all", level:"all", glass:"all" };
let QUIZ = { list:[], i:0, score:0, timer:null, left:0, cat:"all" };
let SIM = null;
const $ = s => document.querySelector(s);
const esc = s => String(s??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.style.display="block"; setTimeout(()=>t.style.display="none",2600); }
function imgTag(src, alt){ return `<img loading="lazy" src="${esc(src)}" alt="${esc(alt)}" onerror="this.onerror=null;this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22800%22 height=%22500%22><rect width=%22800%22 height=%22500%22 fill=%22%23221d16%22/><text x=%22400%22 y=%22260%22 font-size=%2240%22 fill=%22%23c9a227%22 text-anchor=%22middle%22>Bartender Academy</text></svg>'">`; }
function allRecipes(){
  const base = DATA.recipes.filter(r=>!BA.deletedIds.includes(r.id));
  const admin = BA.adminRecipes.map(r=>({...r, custom:true}));
  const mine = BA.customRecipes.map(r=>({...r, custom:true}));
  return [...admin, ...mine, ...base];
}
function getRecipe(id){ return allRecipes().find(r=>r.id===id); }
function levelAr(l){ return {beginner:"مبتدئ",intermediate:"متوسط",advanced:"متقدم"}[l]||l; }
function catAr(c){ return {cocktail:"كوكتيل",mocktail:"موكتيل",juice:"عصير",smoothie:"سموذي"}[c]||c; }
function baRenderXP(){ const el=$("#xpChip"); if(el) el.innerHTML = `المستوى: <b>${baLevel().ar}</b> · XP: <b>${BA.xp}</b>`; }
async function loadData(){
  try{
    const [r,l,q,g] = await Promise.all(["recipes","lessons","quizzes","glossary"].map(f=>fetch(`data/${f}.json`).then(x=>{ if(!x.ok) throw 0; return x.json(); })));
    DATA = { recipes:r, lessons:l, quizzes:q, glossary:g };
    (BA.adminLessons||[]).forEach(al=>{ const c = DATA.lessons.find(x=>x.id===al.courseId); if(c && !c.lessons.some(x=>x.id===al.lesson.id)) c.lessons.push(al.lesson); });
  }catch(e){
    $("#app").innerHTML = `<div class="card"><h3>تعذر تحميل البيانات</h3><p>افتح التطبيق عبر خادم محلي أو GitHub Pages (وليس مباشرة من الملف). جرّب: <code>python3 -m http.server</code> داخل المجلد.</p></div>`;
    throw e;
  }
}
function recipeCard(r){
  const fav = BA.favorites.includes(r.id);
  return `<article class="recipe-card" onclick="BAApp.openRecipe('${r.id}')">
    ${imgTag(r.image, r.name_en)}
    <div class="body"><button class="fav ${fav?"on":""}" onclick="event.stopPropagation();BAApp.toggleFav('${r.id}')" aria-label="مفضلة">★</button>
    <h3>${esc(r.name_en)}</h3>
    <div class="badges"><span class="badge gold">${catAr(r.category)}</span><span class="badge">${levelAr(r.level)}</span><span class="badge">${r.time_min} دقيقة</span><span class="badge">${esc(r.glass)}</span>${BA.mastered.includes(r.id)?'<span class="badge green">✓ أتقنتها</span>':""}</div></div></article>`;
}
// ---------- Dashboard ----------
function viewDashboard(){
  const total = allRecipes().length;
  const done = BA.lessonsDone.length;
  const totalLessons = DATA.lessons.reduce((n,c)=>n+c.lessons.length,0);
  const passed = BA.quizHistory.filter(q=>q.pass).length;
  const prog = totalLessons? Math.round(done/totalLessons*100):0;
  const today = new Date(); const dotd = allRecipes()[ (today.getDate()+today.getMonth()*31) % total ];
  const popular = allRecipes().filter(r=>r.popular).slice(0,6);
  const lastLesson = [...BA.lessonsDone].pop();
  let lastTxt = "لم تبدأ بعد — ابدأ بالدورة الأولى.";
  if(lastLesson){ for(const c of DATA.lessons){ const l=c.lessons.find(x=>x.id===lastLesson); if(l) lastTxt = c.title_ar+" — "+l.title_ar; } }
  const next = DATA.lessons.flatMap(c=>c.lessons.map(l=>({...l,course:c}))).find(l=>!BA.lessonsDone.includes(l.id));
  const lvl = baLevel();
  return `<div class="hero"><div class="tagline">BARTENDER ACADEMY · أكاديمية البارمان</div>
    <h1>أهلاً بك في أكاديميتك، <span>تعلّم فن الميكسولوجي خطوة بخطوة</span></h1>
    <p>كتاب مرجعي، دورات منظمة، اختبارات، ومحاكي عملي — كل تقدمك يُحفظ على جهازك.</p>
    <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn" onclick="BAApp.continueLearning()">متابعة التعلم ←</button><button class="btn ghost" onclick="baGo('library')">تصفح الموسوعة</button></div></div>
  <div class="grid g4">
    <div class="card stat"><div class="num">${lvl.ar}</div><div class="lbl">مستواك الحالي</div><div style="font-size:.8rem;color:var(--muted)">${lvl.next||"أعلى مستوى — واصل الإتقان"}</div></div>
    <div class="card stat"><div class="num">${prog}%</div><div class="lbl">تقدم التعلم</div><div class="progress"><i style="width:${prog}%"></i></div></div>
    <div class="card stat"><div class="num">${BA.mastered.length}</div><div class="lbl">وصفات أتقنتها</div><div class="lbl">من ${total} وصفة</div></div>
    <div class="card stat"><div class="num">${done}/${totalLessons}</div><div class="lbl">دروس مكتملة</div><div class="lbl">اختبارات ناجحة: ${passed}</div></div>
  </div>
  <div class="grid g2 section">
    <div class="card"><h3>آخر درس تعلمته</h3><p style="color:var(--muted)">${esc(lastTxt)}</p>
      <h3 style="margin-top:14px">ما الذي تدرسه لاحقاً؟</h3><p>${next?esc(next.course.title_ar)+" — "+esc(next.title_ar):"أكملت كل الدروس — راجع الاختبارات والمحاكي."}</p>
      ${next?`<button class="btn small" style="margin-top:8px" onclick="BAApp.openLesson('${next.course.id}','${next.id}')">ابدأ الدرس التالي</button>`:""}</div>
    <div class="card"><h3>سلسلة أيام التعلم ${baStreak()} يوم</h3><p style="color:var(--muted)">هدفك اليومي: ${BA.dailyGoal} دروس أو اختبار واحد — عدّل الهدف من صفحة التقدم.</p>
      <h3 style="margin-top:12px">وصفة اليوم</h3><p><b>${esc(dotd.name_en)}</b> — ${catAr(dotd.category)} · ${levelAr(dotd.level)}</p>
      <button class="btn small" onclick="BAApp.openRecipe('${dotd.id}')">عرض الوصفة</button></div>
  </div>
  <div class="section"><h2>أدوات مساعدة</h2><p class="sub">كل أقسام التطبيق في متناول يدك.</p>
  <div class="grid g4">
    <div class="card" style="cursor:pointer" onclick="baGo('creator')"><h3>مختبر الابتكار</h3><p style="color:var(--muted);font-size:.9rem">أنشئ وصفتك الخاصة</p></div>
    <div class="card" style="cursor:pointer" onclick="baGo('glossary')"><h3>قاموس المصطلحات</h3><p style="color:var(--muted);font-size:.9rem">عربي · إنجليزي · فرنسي</p></div>
    <div class="card" style="cursor:pointer" onclick="baGo('progress')"><h3>تقدمي</h3><p style="color:var(--muted);font-size:.9rem">شارات وأهداف ونسخ احتياطي</p></div>
    <div class="card" style="cursor:pointer" onclick="baGo('admin')"><h3>إدارة المحتوى</h3><p style="color:var(--muted);font-size:.9rem">أضف وصفات ودروساً وأسئلة</p></div>
  </div></div>
  <div class="section"><h2>الوصفات الأكثر شعبية</h2><p class="sub">ابدأ بهذه الكلاسيكيات — كلها بمقادير دقيقة ومختبرة.</p>
  <div class="grid g3">${popular.map(recipeCard).join("")}</div></div>`;
}
// ---------- Library ----------
function viewLibrary(){
  const glasses=[...new Set(allRecipes().map(r=>r.glass))];
  let list = allRecipes().filter(r=>{
    if(LIB.cat!=="all"&&r.category!==LIB.cat) return false;
    if(LIB.level!=="all"&&r.level!==LIB.level) return false;
    if(LIB.glass!=="all"&&r.glass!==LIB.glass) return false;
    if(LIB.q){ const q=LIB.q.toLowerCase(); const hay=(r.name_en+" "+r.ingredients.map(i=>i.name).join(" ")).toLowerCase(); if(!hay.includes(q)) return false; }
    return true;
  });
  return `<div class="section" style="margin-top:0"><h2>موسوعة المشروبات</h2><p class="sub">${allRecipes().length} وصفة · ابحث بالاسم أو المكون، وصفِّ حسب النوع والمستوى والكأس.</p>
  <div class="filters"><input id="libSearch" placeholder="ابحث باسم المشروب أو مكون… (مثال: نعناع، روم)" value="${esc(LIB.q)}" oninput="BAApp.libSearch(this.value)">
  <select onchange="BAApp.libFilter('cat',this.value)"><option value="all">كل الأنواع</option><option value="cocktail" ${LIB.cat==="cocktail"?"selected":""}>كوكتيل</option><option value="mocktail" ${LIB.cat==="mocktail"?"selected":""}>موكتيل</option><option value="juice" ${LIB.cat==="juice"?"selected":""}>عصير</option><option value="smoothie" ${LIB.cat==="smoothie"?"selected":""}>سموذي</option></select>
  <select onchange="BAApp.libFilter('level',this.value)"><option value="all">كل المستويات</option><option value="beginner" ${LIB.level==="beginner"?"selected":""}>مبتدئ</option><option value="intermediate" ${LIB.level==="intermediate"?"selected":""}>متوسط</option><option value="advanced" ${LIB.level==="advanced"?"selected":""}>متقدم</option></select>
  <select onchange="BAApp.libFilter('glass',this.value)"><option value="all">كل الكؤوس</option>${glasses.map(g=>`<option ${LIB.glass===g?"selected":""}>${esc(g)}</option>`).join("")}</select>
  <button class="btn ghost small" onclick="BAApp.showFavs()">★ المفضلة (${BA.favorites.length})</button></div>
  ${list.length? `<div class="grid g3">${list.map(recipeCard).join("")}</div>` : `<div class="empty">لا توجد نتائج مطابقة — جرّب كلمة بحث أخرى أو أزل الفلاتر.</div>`}</div>`;
}
function openRecipeModal(id){
  const r=getRecipe(id); if(!r) return;
  const fav=BA.favorites.includes(r.id), mas=BA.mastered.includes(r.id);
  $("#modalBox").innerHTML = `<button class="close-x" onclick="BAApp.closeModal()">إغلاق ×</button>
   ${imgTag(r.image,r.name_en)}<p class="note" style="margin-top:8px">${esc(r.image_note||"صورة توضيحية.")}</p>
   <h2 style="margin-top:12px">${esc(r.name_en)}</h2>
   <div class="badges"><span class="badge gold">${catAr(r.category)}</span><span class="badge">${levelAr(r.level)}</span><span class="badge">${r.method}</span><span class="badge">${r.time_min} دقيقة</span></div>
   <div class="kv"><div><b>الكأس</b><span>${esc(r.glass)}</span></div><div><b>الثلج</b><span>${esc(r.ice)}</span></div><div><b>النكهة</b><span>${esc(r.flavor)}</span></div></div>
   <h3>المكونات والمقادير</h3><ul class="ing">${r.ingredients.map(i=>`<li><span>${esc(i.name)}${i.note?` <small style="color:var(--muted)">(${esc(i.note)})</small>`:""}</span><b>${i.amount} ${esc(i.unit)}</b></li>`).join("")}</ul>
   <p style="margin-top:8px"><button class="btn ghost small" onclick="BAApp.convertUnits('${r.id}')">تحويل ml ←→ oz</button> <span id="convOut" style="color:var(--muted);font-size:.9rem"></span></p>
   <h3 style="margin-top:16px">الأدوات</h3><p>${r.tools.map(esc).join(" · ")}</p>
   <h3 style="margin-top:16px">طريقة التحضير خطوة بخطوة</h3><ol class="steps">${methodSteps(r).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
   <h3 style="margin-top:16px">التزيين Garnish</h3><p>${esc(r.garnish)}</p>
   ${r.history?`<h3 style="margin-top:16px">الأصل والتاريخ</h3><p style="color:var(--muted)">${esc(r.history)}</p>`:""}
   <h3 style="margin-top:16px">نصائح احترافية</h3><ul>${r.tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
   <h3 style="margin-top:16px">الأخطاء الشائعة</h3><ul>${r.mistakes.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
   <h3 style="margin-top:16px">البدائل الممكنة</h3><ul>${r.substitutes.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>
   <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
     <button class="btn" onclick="BAApp.toggleFav('${r.id}');BAApp.openRecipe('${r.id}')">${fav?"★ إزالة من المفضلة":"☆ حفظ في المفضلة"}</button>
     <button class="btn ghost" onclick="BAApp.toggleMastered('${r.id}');BAApp.openRecipe('${r.id}')">${mas?"✓ أتقنتها — إلغاء":"تحديد كوصفة أتقنتها (+10 XP)"}</button>
     <button class="btn ghost" onclick="BAApp.closeModal();BAApp.startSim('${r.id}')">تدرّب عليها في المحاكي</button>
   </div>`;
  $("#modal").classList.add("open");
}

// ---------- Academy ----------
function viewAcademy(){
  return `<div class="section" style="margin-top:0"><h2>الأكاديمية</h2><p class="sub">6 دورات منظمة — أكمل الدروس بالترتيب، وكل درس يمنحك 20 XP.</p>
  <div class="grid g2">${DATA.lessons.map(c=>{
    const done = c.lessons.filter(l=>BA.lessonsDone.includes(l.id)).length;
    const pct = Math.round(done/c.lessons.length*100);
    return `<div class="card course-card" onclick="BAApp.openCourse('${c.id}')"><h3>${esc(c.title_ar)}</h3><div class="en" style="color:var(--muted)">${esc(c.title_en)}</div>
    <p class="meta" style="margin-top:8px">${esc(c.desc_ar)}</p>
    <div class="progress"><i style="width:${pct}%"></i></div><p class="meta">${done}/${c.lessons.length} دروس · ${pct}% · ${levelAr(c.level)}</p></div>`;
  }).join("")}</div></div>`;
}
function viewCourse(id){
  const c = DATA.lessons.find(x=>x.id===id); if(!c) return viewAcademy();
  return `<button class="btn ghost small" onclick="baGo('academy')">← كل الدورات</button>
  <div class="section"><h2>${esc(c.title_ar)}</h2><p class="sub">${esc(c.title_en)} · ${esc(c.desc_ar)}</p>
  ${c.lessons.map((l,i)=>`<div class="card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:12px">
    <div><b>${i+1}. ${esc(l.title_ar)}</b><div style="color:var(--muted);font-size:.88rem">${esc(l.title_en)} · ${l.minutes} دقائق ${BA.lessonsDone.includes(l.id)?"· ✓ مكتمل":""}</div></div>
    <button class="btn small" onclick="BAApp.openLesson('${c.id}','${l.id}')">فتح الدرس</button></div>`).join("")}</div>`;
}
function viewLesson(cid, lid){
  const c = DATA.lessons.find(x=>x.id===cid); const l = c?.lessons.find(x=>x.id===lid); if(!l) return viewAcademy();
  const done = BA.lessonsDone.includes(l.id);
  return `<button class="btn ghost small" onclick="BAApp.openCourse('${cid}')">← ${esc(c.title_ar)}</button>
  <div class="card lesson-body" style="margin-top:14px"><div class="tagline">${esc(c.title_en)}</div><h2>${esc(l.title_ar)}</h2><div style="color:var(--muted)">${esc(l.title_en)} · ${l.minutes} دقائق</div>
  <p style="margin-top:14px">${esc(l.body)}</p>
  <h3>نقاط أساسية</h3><ul>${l.points.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>
  <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
  ${done?`<span class="badge green">✓ درس مكتمل — +20 XP تمت إضافتها</span>`:`<button class="btn" onclick="BAApp.completeLesson('${l.id}')">إكمال الدرس (+20 XP)</button>`}
  <button class="btn ghost" onclick="baGo('quiz')">اختبر نفسك الآن</button></div></div>`;
}
// ---------- Quiz ----------
function viewQuiz(){
  if(QUIZ.list.length===0){
    return `<div class="section" style="margin-top:0"><h2>نظام الاختبارات</h2><p class="sub">أسئلة اختيار من متعدد، مكونات ناقصة، مقادير، أدوات وكؤوس. النجاح من 70% ويمنح 50 XP.</p>
    <div class="card"><h3>اختر نوع الاختبار</h3><div class="chip-row" style="margin-top:10px">
    <button class="chip" onclick="BAApp.startQuiz('all')">اختبار شامل (10 أسئلة)</button>
    <button class="chip" onclick="BAApp.startQuiz('ingredients')">المكونات</button>
    <button class="chip" onclick="BAApp.startQuiz('techniques')">التقنيات</button>
    <button class="chip" onclick="BAApp.startQuiz('amounts')">المقادير</button>
    <button class="chip" onclick="BAApp.startQuiz('tools')">الأدوات والكؤوس</button></div>
    <h3 style="margin-top:20px">سجل اختباراتك</h3>
    ${BA.quizHistory.length? `<table><tr><th>التاريخ</th><th>النوع</th><th>النتيجة</th><th>الحالة</th></tr>${[...BA.quizHistory].reverse().slice(0,10).map(h=>`<tr><td>${esc(h.date.slice(0,10))}</td><td>${esc(h.cat)}</td><td>${h.score}/${h.total}</td><td>${h.pass?"✓ ناجح":"✗ راسب"}</td></tr>`).join("")}</table>`:`<p style="color:var(--muted)">لا توجد اختبارات بعد.</p>`}
    <p style="color:var(--muted);margin-top:12px">نقاط ضعفك حسب آخر الاختبارات: ${weakAreas()}</p></div></div>`;
  }
  const q = QUIZ.list[QUIZ.i];
  const qtype = q.type==="missing"?"المكون الناقص":q.type==="order"?"ترتيب الخطوات":q.type==="match"?"مطابقة":"اختيار من متعدد";
  let body = "";
  if(q.type==="order"){
    const order = [...q.options].sort(()=>Math.random()-.5);
    body = `<p style="color:var(--muted)">اضغط الخطوات بالترتيب الصحيح:</p><div id="quizOpts" style="margin-top:14px">${order.map(o=>`<button class="quiz-opt" onclick="BAApp.orderTap(this,'${esc(o)}')">${esc(o)}</button>`).join("")}</div><button class="btn" style="margin-top:10px" onclick="BAApp.orderCheck()">تحقق من الترتيب</button><div id="orderSel" style="margin-top:10px;color:var(--muted)"></div>`;
  } else if(q.type==="match"){
    body = `<p style="color:var(--muted)">اختر الإجابة الصحيحة لكل عنصر ثم اضغط تحقق:</p><div id="quizOpts" style="margin-top:14px">${q.pairs.map((p,i)=>`<div class="field"><label>${esc(p.left)}</label><select id="match${i}" style="width:100%;background:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px">${p.options.map((o,j)=>`<option value="${j}">${esc(o)}</option>`).join("")}</select></div>`).join("")}</div><button class="btn" style="margin-top:10px" onclick="BAApp.matchCheck()">تحقق من المطابقة</button>`;
  } else {
    body = `<div id="quizOpts" style="margin-top:14px">${q.options.map((o,i)=>`<button class="quiz-opt" onclick="BAApp.answerQuiz(${i})">${esc(o)}</button>`).join("")}</div>`;
  }
  return `<div class="section" style="margin-top:0"><h2>الاختبار — سؤال ${QUIZ.i+1} من ${QUIZ.list.length}</h2>
  <p class="sub">النوع: ${qtype} · الفئة: ${esc(q.category)} · <span id="quizTimer">${QUIZ.timeLeft!=null?("الوقت المتبقي: "+QUIZ.timeLeft+" ثانية"):""}</span></p>
  <div class="progress"><i style="width:${QUIZ.i/QUIZ.list.length*100}%"></i></div>
  <div class="card" style="margin-top:14px"><h3>${esc(q.question)}</h3>${body}
  <div id="quizExplain"></div></div></div>`;
}
// ---------- Simulator ----------
function viewSimulator(){
  if(!SIM){
    return `<div class="section" style="margin-top:0"><h2>محاكي البارمان</h2><p class="sub">زبون يطلب مشروباً — اختر الكأس والمكونات والمقادير والأدوات ورتّب الخطوات، ثم احصل على تقييم وشرح للأخطاء.</p>
    <div class="grid g2">${SIM_ORDERS.map((o,i)=>{ const r=getRecipe(o.recipe); return `<div class="card"><h3>طلب ${i+1}</h3><p>“${esc(o.customer)}”</p><p style="color:var(--muted)">${esc(r.name_en)} · ${levelAr(r.level)}</p><button class="btn small" style="margin-top:8px" onclick="BAApp.startSim('${o.recipe}')">ابدأ التحضير</button></div>`; }).join("")}</div>
    <div class="card" style="margin-top:16px"><h3>تحدي المكونات المحدودة</h3><p style="color:var(--muted)">لديك فقط: روم أبيض، ليمون أخضر، سكر، نعناع، صودا. ما المشروب الذي يمكنك تحضيره؟</p>
    <button class="btn ghost small" onclick="BAApp.openRecipe('mojito')">الإجابة: موهيتو — عرض الوصفة</button></div></div>`;
  }
  const r = getRecipe(SIM.recipe);
  const glasses = ["Highball","Coupe","Old Fashioned","Martini / Coupe","Margarita / Coupe","Hurricane","Collins","Flute","Wine Glass"];
  const allIngs = [...new Set(allRecipes().flatMap(x=>x.ingredients.map(i=>i.name)))].slice(0,24);
  const correctIngs = r.ingredients.map(i=>i.name);
  const ingOptions = [...new Set([...correctIngs, ...allIngs.filter(x=>!correctIngs.includes(x)).slice(0,6)])];
  const toolsPool = ["شيكر Shaker","جيجر","مصفاة Hawthorne","مدق Muddler","ملعقة بار","كأس خلط Mixing Glass","خلاط Blender","مصفاة Julep"];
  return `<div class="section" style="margin-top:0"><button class="btn ghost small" onclick="BAApp.exitSim()">← كل الطلبات</button>
  <h2 style="margin-top:10px">طلب الزبون</h2><div class="callout">“${esc(SIM.customer)}” — <b>${esc(r.name_en)}</b></div>
  <div class="card" style="margin-top:14px"><h3>1) اختر الكأس الصحيح</h3><div class="chip-row">${glasses.map(g=>`<button class="chip ${SIM.glass===g?"sel":""}" onclick="BAApp.simPick('glass','${esc(g)}')">${esc(g)}</button>`).join("")}</div>
  <h3 style="margin-top:16px">2) اختر المكونات (اضغط للتبديل)</h3><div class="chip-row">${ingOptions.map(g=>`<button class="chip ${SIM.ings.includes(g)?"sel":""}" onclick="BAApp.simToggleIng('${esc(g)}')">${esc(g)}</button>`).join("")}</div>
  <h3 style="margin-top:16px">3) المقادير — اختر الكمية الصحيحة للمكون الرئيسي (${esc(correctIngs[0])})</h3><div class="chip-row">${[15,25,30,45,50,60,90].map(v=>`<button class="chip ${SIM.amount===v?"sel":""}" onclick="BAApp.simPick('amount',${v})">${v} ml</button>`).join("")}</div>
  <h3 style="margin-top:16px">4) اختر أدوات التحضير</h3><div class="chip-row">${toolsPool.map(g=>`<button class="chip ${SIM.tools.includes(g)?"sel":""}" onclick="BAApp.simToggleTool('${esc(g)}')">${esc(g)}</button>`).join("")}</div>
  <h3 style="margin-top:16px">5) رتّب خطوات العمل — اضغط بالترتيب الصحيح</h3><p style="color:var(--muted)">الخطوات الصحيحة: ${methodSteps(r).length} خطوات. اضغط الخطوة التالية المتوقعة.</p>
  <div class="chip-row">${methodSteps(r).map((s,i)=>`<button class="chip ${SIM.stepsDone.includes(i)?"sel":""}" onclick="BAApp.simStep(${i})">${i+1}. ${esc(s.slice(0,40))}…</button>`).join("")}</div>
  <h3 style="margin-top:16px">6) التزيين</h3><div class="chip-row">${[r.garnish,"شريحة برتقال فقط","لا تزيين","كرز فقط"].map(g=>`<button class="chip ${SIM.garnish===g?"sel":""}" onclick="BAApp.simPick('garnish','${esc(g)}')">${esc(g)}</button>`).join("")}</div>
  <div style="margin-top:18px"><button class="btn" onclick="BAApp.simEvaluate()">قيّم تحضيري</button></div>
  <div id="simResult" style="margin-top:14px"></div></div></div>`;
}
// ---------- Creator ----------
function viewCreator(){
  const mine = BA.customRecipes;
  return `<div class="section" style="margin-top:0"><h2>مختبر الابتكار — Recipe Creator</h2><p class="sub">أنشئ وصفتك الخاصة، احسب النسب وحوّل المقادير تلقائياً، واحفظها في مكتبتك.</p>
  <div class="grid g2"><div class="card"><h3>وصفة جديدة</h3>
   <div class="field"><label>اسم الوصفة (عربي)</label><input id="crAr" placeholder="مثال: موهيتو التوت البري"></div>
   <div class="field"><label>الاسم بالإنجليزية</label><input id="crEn" placeholder="Berry Mojito"></div>
   <div class="field"><label>النوع</label><select id="crCat"><option value="mocktail">موكتيل</option><option value="cocktail">كوكتيل</option><option value="juice">عصير</option><option value="smoothie">سموذي</option></select></div>
   <div class="field"><label>طريقة التحضير</label><select id="crMethod"><option>Shaken</option><option>Stirred</option><option>Built</option><option>Muddled</option><option>Blended</option><option>Layered</option></select></div>
   <div class="field"><label>الكأس</label><input id="crGlass" value="Highball"></div>
   <div class="field"><label>المكونات — سطر لكل مكون: الاسم، الكمية، الوحدة (مثال: عصير ليمون، 30، ml)</label><textarea id="crIngs" rows="4" placeholder="عصير ليمون، 30، ml&#10;شراب سكر، 20، ml&#10;ماء صودا، 100، ml"></textarea></div>
   <div class="field"><label>التزيين</label><input id="crGarnish" placeholder="Lemon slice and mint"></div>
   <div class="field"><label>صورة الوصفة (اختياري، من جهازك — حتى 500KB)</label><input type="file" accept="image/*" onchange="BAApp.creatorImage(this)"></div>
   <button class="btn" onclick="BAApp.saveCreator()">حفظ الوصفة</button>
   <p style="color:var(--muted);margin-top:10px" id="crRatio"></p></div>
  <div class="card"><h3>محول المقادير</h3><p style="color:var(--muted)">1 oz = 29.57 ml</p>
   <div class="field"><label>القيمة</label><input id="cvVal" type="number" value="50" oninput="BAApp.convert()"></div>
   <div class="field"><label>من</label><select id="cvFrom" onchange="BAApp.convert()"><option value="ml">ml</option><option value="oz">oz</option></select></div>
   <div id="cvOut" style="font-size:1.2rem;color:var(--gold2)">50 ml = 1.69 oz</div>
   <h3 style="margin-top:18px">وصفاتي (${mine.length})</h3>
   ${mine.length? mine.map(r=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(r.name_en)}</span><span><button class="btn ghost small" onclick="BAApp.openRecipe('${r.id}')">عرض</button> <button class="btn danger small" onclick="BAApp.deleteCreator('${r.id}')">حذف</button></span></div>`).join("") : `<p style="color:var(--muted)">لم تنشئ وصفات بعد.</p>`}</div></div></div>`;
}
// ---------- Glossary / Progress / Admin ----------
function viewGlossary(){
  return `<div class="section" style="margin-top:0"><h2>قاموس المصطلحات</h2><p class="sub">عربي · إنجليزي · فرنسي — ابحث عن أي مصطلح أو أداة.</p>
  <div class="filters"><input placeholder="ابحث… Shaker، مدق، Jigger" oninput="BAApp.glossSearch(this.value)"></div>
  <div id="glossList">${glossRows("")}</div></div>`;
}
function viewProgress(){
  const totalLessons = DATA.lessons.reduce((n,c)=>n+c.lessons.length,0);
  const badges = [
    {id:"b1", name:"أول خطوة", ok: BA.lessonsDone.length>=1},
    {id:"b2", name:"قارئ نهم — 10 دروس", ok: BA.lessonsDone.length>=10},
    {id:"b3", name:"ناجح أول اختبار", ok: BA.quizHistory.some(q=>q.pass)},
    {id:"b4", name:"خبير اختبارات — 3 نجاحات", ok: BA.quizHistory.filter(q=>q.pass).length>=3},
    {id:"b5", name:"أتقن 5 وصفات", ok: BA.mastered.length>=5},
    {id:"b6", name:"مبتكر — أنشأ وصفة", ok: BA.customRecipes.length>=1},
    {id:"b7", name:"سلسلة 3 أيام", ok: baStreak()>=3},
  ];
  return `<div class="section" style="margin-top:0"><h2>تقدمي ومستواي</h2>
  <div class="grid g3"><div class="card stat"><div class="num">${BA.xp} XP</div><div class="lbl">المستوى: ${baLevel().ar} (${baLevel().name})</div><div class="lbl">${baLevel().next||"أعلى مستوى"}</div></div>
  <div class="card stat"><div class="num">${baStreak()} يوم</div><div class="lbl">سلسلة التعلم المتتالية</div></div>
  <div class="card stat"><div class="num">${BA.lessonsDone.length}/${totalLessons}</div><div class="lbl">الدروس المكتملة</div><div class="lbl">أنجزت اليوم: ${Object.values(BA.lessonDates||{}).filter(d=>d===new Date().toISOString().slice(0,10)).length} درس</div></div></div>
  <div class="card" style="margin-top:16px"><h3>شارات الإنجاز</h3><div class="badge-list" style="margin-top:10px">${badges.map(b=>`<span class="award ${b.ok?"":"locked"}">${b.ok?"★":"○"} ${esc(b.name)}</span>`).join("")}</div>
  <h3 style="margin-top:18px">الهدف اليومي</h3><p style="color:var(--muted)">هدفك الحالي: ${BA.dailyGoal} دروس/يوم. غيّره:</p>
  <div class="chip-row">${[1,2,3,5].map(n=>`<button class="chip ${BA.dailyGoal===n?"sel":""}" onclick="BAApp.setGoal(${n})">${n} دروس</button>`).join("")}</div>
  <h3 style="margin-top:18px">البيانات والنسخ الاحتياطي</h3><div style="display:flex;gap:10px;flex-wrap:wrap">
  <button class="btn small" onclick="baExport()">تصدير البيانات JSON</button>
  <label class="btn ghost small" style="cursor:pointer">استيراد نسخة احتياطية<input type="file" accept=".json" class="hidden" onchange="BAApp.importFile(this)"></label>
  <button class="btn danger small" onclick="baReset()">إعادة تعيين التقدم</button></div>
  <p style="color:var(--muted);margin-top:10px">بياناتك تُحفظ محلياً في LocalStorage على جهازك فقط، وتبقى بعد إغلاق المتصفح.</p></div>
  <div class="card" style="margin-top:16px"><h3>قائمة الوصفات المتقنة (${BA.mastered.length})</h3>
  ${BA.mastered.length? BA.mastered.map(id=>{const r=getRecipe(id); return r?`<div>${esc(r.name_en)}</div>`:"";}).join(""):`<p style="color:var(--muted)">لم تتقن وصفات بعد — افتح أي وصفة واضغط «تحديد كوصفة أتقنتها».</p>`}</div></div>`;
}
function viewAdmin(){
  return `<div class="section" style="margin-top:0"><h2>لوحة إدارة المحتوى (محلية)</h2><p class="sub">إدارة محلية على جهازك فقط — لا كلمات مرور ولا خادم. التعديلات تُحفظ في LocalStorage.</p>
  <div class="grid g2"><div class="card"><h3>إضافة / تعديل وصفة</h3>
  <div class="field"><label>معرّف (id) — بالإنجليزية بدون مسافات</label><input id="adId" placeholder="my-drink"></div>
  <div class="field"><label>الاسم بالعربية</label><input id="adAr"></div>
  <div class="field"><label>الاسم بالإنجليزية</label><input id="adEn"></div>
  <div class="field"><label>النوع</label><select id="adCat"><option value="cocktail">كوكتيل</option><option value="mocktail">موكتيل</option><option value="juice">عصير</option><option value="smoothie">سموذي</option></select></div>
  <div class="field"><label>المستوى</label><select id="adLevel"><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option></select></div>
  <div class="field"><label>المكونات (سطر لكل مكون: الاسم، الكمية، الوحدة)</label><textarea id="adIngs" rows="3"></textarea></div>
  <button class="btn" onclick="BAApp.adminSave()">حفظ الوصفة</button></div>
  <div class="card"><h3>الوصفات المضافة محلياً (${BA.adminRecipes.length})</h3>
  ${BA.adminRecipes.length? BA.adminRecipes.map(r=>`<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(r.name_en)}</span><button class="btn danger small" onclick="BAApp.adminDelete('${r.id}')">حذف</button></div>`).join(""):`<p style="color:var(--muted)">لا وصفات مضافة بعد.</p>`}
  <h3 style="margin-top:16px">حذف وصفة من الموسوعة</h3><p style="color:var(--muted)">اختر وصفة لإخفائها محلياً (يمكن استعادتها بإعادة التعيين).</p>
  <select id="adDel" style="width:100%;background:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px">${allRecipes().slice(0,40).map(r=>`<option value="${r.id}">${esc(r.name_en)}</option>`).join("")}</select>
  <button class="btn danger small" style="margin-top:8px" onclick="BAApp.adminHide()">إخفاء الوصفة</button>
  <h3 style="margin-top:16px">إضافة سؤال اختبار</h3><div class="field"><input id="adQ" placeholder="نص السؤال"></div><div class="field"><input id="adOpts" placeholder="خيارات مفصولة بـ | مثال: أ|ب|ج|د"></div><div class="field"><input id="adCorrect" type="number" min="0" max="3" value="0" placeholder="رقم الإجابة الصحيحة (0-3)"></div>
  <button class="btn ghost small" onclick="BAApp.adminAddQuiz()">إضافة السؤال</button>
  <h3 style="margin-top:16px">إضافة درس إلى دورة</h3>
  <div class="field"><select id="adCourse">${DATA.lessons.map(c=>`<option value="${c.id}">${esc(c.title_ar)}</option>`).join("")}</select></div>
  <div class="field"><input id="adLessonAr" placeholder="عنوان الدرس بالعربية"></div>
  <div class="field"><input id="adLessonEn" placeholder="Lesson title in English"></div>
  <div class="field"><textarea id="adLessonBody" rows="3" placeholder="شرح الدرس"></textarea></div>
  <button class="btn ghost small" onclick="BAApp.adminAddLesson()">إضافة الدرس</button></div></div></div>`;
}
// ---------- Render / actions ----------
const BAApp = {
  render(){
    const v = baCurrentView(); const app = $("#app");
    baTouchDay(); baSave(BA); baRenderXP();
    if(v==="dashboard") app.innerHTML = viewDashboard();
    else if(v==="library") app.innerHTML = viewLibrary();
    else if(v==="academy") app.innerHTML = viewAcademy();
    else if(v==="quiz") app.innerHTML = viewQuiz();
    else if(v==="simulator") app.innerHTML = viewSimulator();
    else if(v==="creator") app.innerHTML = viewCreator();
    else if(v==="glossary") app.innerHTML = viewGlossary();
    else if(v==="progress") app.innerHTML = viewProgress();
    else if(v==="admin") app.innerHTML = viewAdmin();
    else if(v.startsWith("course/")) app.innerHTML = viewCourse(v.split("/")[1]);
    else if(v.startsWith("lesson/")){ const [,cid,lid]=v.split("/"); app.innerHTML = viewLesson(cid,lid); }
    else app.innerHTML = viewDashboard();
    window.scrollTo({top:0});
  },
  continueLearning(){ const next = DATA.lessons.flatMap(c=>c.lessons.map(l=>({...l,course:c}))).find(l=>!BA.lessonsDone.includes(l.id)); if(next) this.openLesson(next.course.id,next.id); else baGo("quiz"); },
  openCourse(id){ baGo("course/"+id); }, openLesson(cid,lid){ baGo("lesson/"+cid+"/"+lid); },
  completeLesson(id){ if(!BA.lessonsDone.includes(id)){ BA.lessonsDone.push(id); BA.lessonDates = BA.lessonDates||{}; BA.lessonDates[id]=new Date().toISOString().slice(0,10); baAddXP(20); toast("أحسنت! +20 XP"); this.render(); } },
  openRecipe(id){ openRecipeModal(id); }, closeModal(){ $("#modal").classList.remove("open"); },
  toggleFav(id){ const i=BA.favorites.indexOf(id); if(i>=0) BA.favorites.splice(i,1); else BA.favorites.push(id); baSave(BA); toast(i>=0?"أُزيلت من المفضلة":"أُضيفت إلى المفضلة ★"); this.render(); if($("#modal").classList.contains("open")) openRecipeModal(id); },
  toggleMastered(id){ const i=BA.mastered.indexOf(id); if(i>=0){ BA.mastered.splice(i,1); baSave(BA); } else { BA.mastered.push(id); baAddXP(10); toast("رائع! +10 XP — وصفة أتقنتها"); } baSave(BA); this.render(); },
  convertUnits(id){ const r=getRecipe(id); const out=$("#convOut"); if(!out) return; const main=r.ingredients.filter(i=>i.unit==="ml").slice(0,3).map(i=>`${i.name}: ${i.amount} ml = ${(i.amount/29.57).toFixed(2)} oz`).join(" · "); out.textContent = main || "لا توجد مقادير ml في هذه الوصفة."; },
  libSearch(v){ LIB.q=v; const app=$("#app"); const keep=document.activeElement; app.innerHTML=viewLibrary(); const inp=$("#libSearch"); if(inp){ inp.focus(); inp.setSelectionRange(inp.value.length,inp.value.length); } },
  libFilter(k,v){ LIB[k]=v; this.render(); },
  showFavs(){ LIB.q=""; const favs = allRecipes().filter(r=>BA.favorites.includes(r.id)); $("#app").innerHTML = `<div class="section"><h2>وصفاتي المفضلة ★</h2><button class="btn ghost small" onclick="baGo('library')">← كل الوصفات</button><div class="grid g3" style="margin-top:14px">${favs.length?favs.map(recipeCard).join(""):`<p style="color:var(--muted)">لا مفضلات بعد.</p>`}</div></div>`; },
  startQuiz(cat){
    let pool = DATA.quizzes.filter(q=>cat==="all"||q.category===cat||(cat==="tools"&&(q.category==="tools"||q.category==="glassware")));
    pool = [...pool, ...BA.quizAdded.filter(q=>cat==="all"||q.category===cat)];
    QUIZ.list = pool.sort(()=>Math.random()-.5).slice(0,10); QUIZ.i=0; QUIZ.score=0; QUIZ.cat=cat; QUIZ.orderSel=[]; QUIZ.wrongCats=[];
    QUIZ.timeLeft = QUIZ.list.length*20;
    clearInterval(QUIZ.timer);
    QUIZ.timer = setInterval(()=>{ QUIZ.timeLeft--; const el=document.querySelector("#quizTimer"); if(el) el.textContent="الوقت المتبقي: "+QUIZ.timeLeft+" ثانية"; if(QUIZ.timeLeft<=0){ clearInterval(QUIZ.timer); toast("انتهى الوقت!"); BAApp.finishQuiz(); } }, 1000);
    this.render();
  },
  answerQuiz(i){
    const q=QUIZ.list[QUIZ.i]; const opts=[...document.querySelectorAll("#quizOpts .quiz-opt")];
    opts.forEach((b,j)=>{ b.disabled=true; if(j===q.correct) b.classList.add("correct"); else if(j===i) b.classList.add("wrong"); });
    const ok = i===q.correct; if(ok) QUIZ.score++; else { QUIZ.wrongCats = QUIZ.wrongCats||[]; QUIZ.wrongCats.push(q.category); }
    $("#quizExplain").innerHTML = `<div class="note" style="margin-top:10px">${ok?"✓ إجابة صحيحة!":"✗ إجابة غير صحيحة."} ${esc(q.explain)}</div><button class="btn" style="margin-top:12px" onclick="BAApp.nextQuiz()">${QUIZ.i+1>=QUIZ.list.length?"عرض النتيجة":"السؤال التالي"}</button>`;
  },
  orderTap(btn, val){ if(!QUIZ.orderSel.includes(val)){ QUIZ.orderSel.push(val); btn.classList.add("correct"); btn.disabled=true; } const el=document.querySelector("#orderSel"); if(el) el.textContent = "ترتيبك: " + QUIZ.orderSel.join(" ← "); },
  orderCheck(){
    const q=QUIZ.list[QUIZ.i]; const ok = JSON.stringify(QUIZ.orderSel)===JSON.stringify(q.options);
    if(ok) QUIZ.score++; else { QUIZ.wrongCats.push(q.category); }
    document.querySelectorAll("#quizOpts .quiz-opt").forEach(b=>b.disabled=true);
    $("#quizExplain").innerHTML = `<div class="note" style="margin-top:10px">${ok?"✓ ترتيب صحيح!":"✗ الترتيب غير صحيح."} ${esc(q.explain)}<br>الترتيب الصحيح: ${q.options.map(esc).join(" ← ")}</div><button class="btn" style="margin-top:12px" onclick="BAApp.nextQuiz()">${QUIZ.i+1>=QUIZ.list.length?"عرض النتيجة":"السؤال التالي"}</button>`;
    QUIZ.orderSel=[];
  },
  matchCheck(){
    const q=QUIZ.list[QUIZ.i]; let ok=0;
    q.pairs.forEach((p,i)=>{ const v=parseInt(document.querySelector("#match"+i).value); if(v===p.correct) ok++; });
    const all = ok===q.pairs.length; if(all) QUIZ.score++; else QUIZ.wrongCats.push(q.category);
    $("#quizExplain").innerHTML = `<div class="note" style="margin-top:10px">${all?"✓ مطابقة صحيحة كاملة!":"✗ بعض المطابقات غير صحيحة — أصبْتَ "+ok+" من "+q.pairs.length+"."} ${esc(q.explain)}</div><button class="btn" style="margin-top:12px" onclick="BAApp.nextQuiz()">${QUIZ.i+1>=QUIZ.list.length?"عرض النتيجة":"السؤال التالي"}</button>`;
  },
  finishQuiz(){
    const total = QUIZ.list.length, score = QUIZ.score, cat = QUIZ.cat;
    clearInterval(QUIZ.timer);
    const pass = total? score/total>=0.7 : false;
    BA.quizHistory.push({date:new Date().toISOString(), cat, score, total, pass, wrongCats:QUIZ.wrongCats||[]});
    if(pass) baAddXP(50); baSave(BA);
    QUIZ.list=[]; QUIZ.wrongCats=[]; QUIZ.timeLeft=null;
    $("#app").innerHTML = `<div class="card" style="margin-top:20px;text-align:center"><h2>${pass?"ناجح!":"حاول مرة أخرى"}</h2><p style="font-size:1.4rem">نتيجتك: ${score}/${total}</p><p>${pass?"أضفنا لك 50 XP.":"تحتاج 70% للنجاح — راجع الدروس ثم أعد المحاولة."}</p><div style="display:flex;gap:10px;justify-content:center;margin-top:14px"><button class="btn" onclick="BAApp.startQuiz('${cat}')">إعادة الاختبار</button><button class="btn ghost" onclick="baGo('academy')">مراجعة الدروس</button><button class="btn ghost" onclick="BAApp.render();baGo('quiz')">سجل الاختبارات</button></div></div>`;
  },
  nextQuiz(){
    QUIZ.i++;
    if(QUIZ.i>=QUIZ.list.length){
      this.finishQuiz(); return;
    }
    this.render();
  },
  startSim(recipeId){ const o = SIM_ORDERS.find(x=>x.recipe===recipeId) || {recipe:recipeId, customer:"أريد هذا المشروب."}; SIM={recipe:recipeId, customer:o.customer, glass:"", ings:[], amount:0, tools:[], stepsDone:[], garnish:""}; baGo("simulator"); },
  exitSim(){ SIM=null; this.render(); },
  simPick(k,v){ SIM[k]=v; this.render(); },
  simToggleIng(g){ const i=SIM.ings.indexOf(g); if(i>=0) SIM.ings.splice(i,1); else SIM.ings.push(g); this.render(); },
  simToggleTool(g){ const i=SIM.tools.indexOf(g); if(i>=0) SIM.tools.splice(i,1); else SIM.tools.push(g); this.render(); },
  simStep(i){ if(SIM.stepsDone.includes(i)) return; if(i===SIM.stepsDone.length){ SIM.stepsDone.push(i); } else { toast("هذا ليس الترتيب الصحيح — ابدأ بالخطوة الأولى المتوقعة"); } this.render(); },
  simEvaluate(){
    const r=getRecipe(SIM.recipe); let score=0; const notes=[];
    if(SIM.glass===r.glass){score+=20;} else notes.push(`الكأس الصحيح هو ${r.glass} وليس ${SIM.glass||"—"}.`);
    const correctIngs=r.ingredients.map(i=>i.name);
    const hit=correctIngs.filter(x=>SIM.ings.includes(x)).length;
    score+=Math.round(30*hit/correctIngs.length);
    if(hit<correctIngs.length) notes.push(`فاتك ${correctIngs.length-hit} من المكونات: ${correctIngs.filter(x=>!SIM.ings.includes(x)).join("، ")}.`);
    if(SIM.amount===r.ingredients[0].amount) score+=15; else notes.push(`الكمية الصحيحة للمكون الرئيسي (${r.ingredients[0].name}) هي ${r.ingredients[0].amount} ml.`);
    const needTools = r.tools; const thit=needTools.filter(t=>SIM.tools.some(s=>t.includes(s.split(" ")[0])||s.includes(t.split(" ")[0]))).length;
    score+=Math.round(15*thit/Math.max(1,needTools.length));
    if(SIM.stepsDone.length===methodSteps(r).length) score+=10; else notes.push(`أكملت ${SIM.stepsDone.length} من ${methodSteps(r).length} خطوات بالترتيب.`);
    if(SIM.garnish===r.garnish) score+=10; else notes.push(`التزيين الصحيح: ${r.garnish}.`);
    score=Math.min(100,score);
    if(score>=80) baAddXP(30);
    $("#simResult").innerHTML = `<div class="card"><h3>نتيجتك: ${score}/100 ${score>=80?"ممتاز! +30 XP":score>=50?"جيد — راجع الملاحظات":"تحتاج مراجعة الوصفة"}</h3>${notes.length?`<ul style="margin-top:10px">${notes.map(n=>`<li>${esc(n)}</li>`).join("")}</ul>`:`<p>تحضير مثالي — كل العناصر صحيحة.</p>`}<button class="btn ghost small" style="margin-top:10px" onclick="BAApp.openRecipe('${r.id}')">مراجعة الوصفة الكاملة</button></div>`;
    document.querySelector("#simResult")?.scrollIntoView({behavior:"smooth"});
  },
  saveCreator(){
    const ar=$("#crAr").value.trim(), en=$("#crEn").value.trim();
    if(!ar||!en){ toast("اكتب اسم الوصفة بالعربية والإنجليزية"); return; }
    const ings=$("#crIngs").value.split("\n").filter(Boolean).map(line=>{ const p=line.split(",").map(s=>s.trim()); return {name:p[0]||line, amount:parseFloat(p[1])||0, unit:p[2]||"ml", note:""}; });
    const total=ings.reduce((n,i)=>n+(i.unit==="ml"?i.amount:0),0);
    const r={id:"my-"+Date.now(), name_ar:en, name_en:en, category:$("#crCat").value, level:"beginner", difficulty:1, time_min:5, glass:$("#crGlass").value||"Highball", ice:"ثلج مكعبات", flavor:"وصفة خاصة", method:$("#crMethod").value, ingredients:ings, tools:["جيجر","ملعقة بار"], garnish:$("#crGarnish").value||"—", tips:[], mistakes:[], substitutes:[], history:"", popular:false, image:(window.BA_CREATOR_IMG||IMGS_FALLBACK), image_note: window.BA_CREATOR_IMG?"صورة وصفتك الخاصة.":"وصفتك الخاصة — أضف صورة من معرضك لاحقاً."};
    window.BA_CREATOR_IMG=null;
    BA.customRecipes.push(r); baSave(BA); baAddXP(20); toast("حُفظت وصفتك! +20 XP"); this.render();
  },
  creatorImage(inp){ const f=inp.files&&inp.files[0]; if(!f) return; if(f.size>500*1024){ toast("الصورة كبيرة — اختر صورة أصغر من 500KB"); return; } const r=new FileReader(); r.onload=()=>{ window.BA_CREATOR_IMG=r.result; toast("تم اختيار الصورة"); }; r.readAsDataURL(f); },
  deleteCreator(id){ BA.customRecipes=BA.customRecipes.filter(r=>r.id!==id); baSave(BA); this.render(); },
  convert(){ const v=parseFloat($("#cvVal").value)||0; const from=$("#cvFrom").value; const out = from==="ml"? `${v} ml = ${(v/29.57).toFixed(2)} oz` : `${v} oz = ${(v*29.57).toFixed(1)} ml`; $("#cvOut").textContent=out; },
  glossSearch(v){ $("#glossList").innerHTML=glossRows(v); },
  setGoal(n){ BA.dailyGoal=n; baSave(BA); toast("هدفك اليومي: "+n+" دروس"); this.render(); },
  importFile(inp){ if(inp.files[0]) baImport(inp.files[0], ok=>{ toast(ok?"تم استيراد النسخة الاحتياطية":"ملف غير صالح"); if(ok) location.reload(); }); },
  adminSave(){
    const id=$("#adId").value.trim()||("admin-"+Date.now());
    const ings=$("#adIngs").value.split("\n").filter(Boolean).map(line=>{ const p=line.split(",").map(s=>s.trim()); return {name:p[0]||line, amount:parseFloat(p[1])||0, unit:p[2]||"ml", note:""}; });
    const r={id, name_ar:$("#adAr").value.trim()||"وصفة جديدة", name_en:$("#adEn").value.trim()||"New Drink", category:$("#adCat").value, level:$("#adLevel").value, difficulty:1, time_min:5, glass:"Highball", ice:"ثلج مكعبات", flavor:"", method:"Built", ingredients:ings.length?ings:[{name:"ماء",amount:100,unit:"ml",note:""}], tools:["جيجر"], garnish:"—", tips:[], mistakes:[], substitutes:[], history:"", popular:false, image:IMGS_FALLBACK, image_note:"صورة توضيحية."};
    BA.adminRecipes=BA.adminRecipes.filter(x=>x.id!==id); BA.adminRecipes.push(r); baSave(BA); toast("حُفظت الوصفة"); this.render();
  },
  adminDelete(id){ BA.adminRecipes=BA.adminRecipes.filter(r=>r.id!==id); baSave(BA); this.render(); },
  adminHide(){ const id=$("#adDel").value; if(!BA.deletedIds.includes(id)) BA.deletedIds.push(id); baSave(BA); toast("أُخفيت الوصفة محلياً"); this.render(); },
  adminAddLesson(){
    const cid=$("#adCourse").value; const ar=$("#adLessonAr").value.trim(), en=$("#adLessonEn").value.trim();
    if(!ar||!en){ toast("اكتب عنوان الدرس بالعربية والإنجليزية"); return; }
    BA.adminLessons = BA.adminLessons||[];
    const lesson={id:"al"+Date.now(), title_ar:ar, title_en:en, body:$("#adLessonBody").value.trim()||"درس أضفته من لوحة الإدارة.", points:[], minutes:5};
    BA.adminLessons.push({courseId:cid, lesson}); baSave(BA);
    const c=DATA.lessons.find(x=>x.id===cid); if(c) c.lessons.push(lesson);
    toast("أُضيف الدرس"); this.render();
  },
  adminAddQuiz(){
    const q=$("#adQ").value.trim(); const opts=$("#adOpts").value.split("|").map(s=>s.trim()).filter(Boolean);
    if(!q||opts.length<2){ toast("اكتب السؤال وخيارين على الأقل"); return; }
    BA.quizAdded.push({id:"aq"+Date.now(), question:q, options:opts, correct:parseInt($("#adCorrect").value)||0, explain:"سؤال أضفته من لوحة الإدارة.", type:"mcq", category:"general"});
    baSave(BA); toast("أُضيف السؤال"); this.render();
  },
};
const IMGS_FALLBACK = "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=900&q=80";
window.BAApp = BAApp;
document.addEventListener("DOMContentLoaded", async ()=>{
  baTouchDay(); baSave(BA);
  try{ await loadData(); }catch(e){ return; }
  baSetActiveNav(); BAApp.render();
  if("serviceWorker" in navigator){ navigator.serviceWorker.register("sw.js").catch(()=>{}); }
});
