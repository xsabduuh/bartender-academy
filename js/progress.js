// progress.js — حساب شارات الإنجاز من حالة المتعلم
function baBadges(){
  return [
    {name:"أول خطوة", ok: BA.lessonsDone.length>=1},
    {name:"قارئ نهم — 10 دروس", ok: BA.lessonsDone.length>=10},
    {name:"ناجح أول اختبار", ok: BA.quizHistory.some(q=>q.pass)},
    {name:"خبير اختبارات — 3 نجاحات", ok: BA.quizHistory.filter(q=>q.pass).length>=3},
    {name:"أتقن 5 وصفات", ok: BA.mastered.length>=5},
    {name:"مبتكر — أنشأ وصفة", ok: BA.customRecipes.length>=1},
    {name:"سلسلة 3 أيام", ok: baStreak()>=3},
  ];
}
