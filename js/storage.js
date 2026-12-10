// storage.js — حفظ تقدم المتعلم في LocalStorage (بدون خادم)
const BA_KEY = "bartender_academy_v1";
const BA_DEFAULT = { xp:0, lessonsDone:[], quizHistory:[], favorites:[], mastered:[], customRecipes:[], adminRecipes:[], adminLessons:[], lessonDates:{}, deletedIds:[], visitDates:[], dailyGoal:3, quizAdded:[], createdAt: new Date().toISOString() };
function baLoad(){
  try{ const raw = localStorage.getItem(BA_KEY); if(!raw) return {...BA_DEFAULT};
    const d = JSON.parse(raw); return {...BA_DEFAULT, ...d};
  }catch(e){ return {...BA_DEFAULT}; }
}
function baSave(state){ try{ localStorage.setItem(BA_KEY, JSON.stringify(state)); }catch(e){} }
let BA = baLoad();
function baAddXP(n){ BA.xp += n; baTouchDay(); baSave(BA); baRenderXP(); }
function baTouchDay(){
  const t = new Date().toISOString().slice(0,10);
  if(!BA.visitDates.includes(t)){ BA.visitDates.push(t); BA.visitDates = BA.visitDates.slice(-90); }
}
function baStreak(){
  const days = new Set(BA.visitDates); let s=0; const d=new Date();
  while(days.has(d.toISOString().slice(0,10))){ s++; d.setDate(d.getDate()-1); }
  return s;
}
function baLevel(){
  const passed = BA.quizHistory.filter(q=>q.pass).length;
  if(BA.xp>=800 && passed>=3) return {name:"Advanced", ar:"متقدم", next:null};
  if(BA.xp>=300 && passed>=1) return {name:"Intermediate", ar:"متوسط", next:"Advanced — تحتاج 800 XP و 3 اختبارات ناجحة"};
  return {name:"Beginner", ar:"مبتدئ", next:"Intermediate — تحتاج 300 XP واختباراً ناجحاً واحداً"};
}
function baExport(){
  const blob = new Blob([JSON.stringify(BA,null,2)], {type:"application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = "bartender-academy-backup.json"; a.click(); URL.revokeObjectURL(a.href);
}
function baImport(file, done){
  const r = new FileReader();
  r.onload = ()=>{ try{ const d = JSON.parse(r.result); BA = {...BA_DEFAULT, ...d}; baSave(BA); done(true); }catch(e){ done(false); } };
  r.readAsText(file);
}
function baReset(){ if(confirm("هل أنت متأكد من إعادة تعيين كل التقدم؟ لا يمكن التراجع.")){ localStorage.removeItem(BA_KEY); location.reload(); } }
