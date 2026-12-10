// quizzes.js — تحليل نقاط الضعف من سجل الاختبارات
function weakAreas(){
  const wrong = BA.quizHistory.flatMap(h=>h.wrongCats||[]);
  if(!wrong.length) return "لا بيانات بعد — ابدأ أول اختبار.";
  const c={}; wrong.forEach(x=>c[x]=(c[x]||0)+1);
  return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,v])=>`${k} (${v} أخطاء) — راجع الدروس المرتبطة`).join(" · ");
}
