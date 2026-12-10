// recipes.js — خطوات تحضير خاصة بكل مشروب، مبنية من مكوناته ومقاديره الفعلية
function methodSteps(r){
  const names = a => a.map(i=>`${i.name} (${i.amount} ${i.unit})`).join("، ");
  const solids = r.ingredients.filter(i=>/Mint|Basil|Strawberr|Blueberr|Raspberr|Cucumber|Watermelon|Apple|Mango|Ginger|Celery|Lime,|Lemon,/i.test(i.name) && !/juice/i.test(i.name));
  const liquids = r.ingredients.filter(i=>!solids.includes(i));
  const gas = r.ingredients.find(i=>/Soda|Sparkling|Tonic|Cola|Ginger Ale|Ginger Beer|Prosecco|Champagne/i.test(i.name));
  const steps = [];
  steps.push(`برّد كأس ${r.glass} جيداً قبل البدء.`);
  if(r.method==="Muddled" && solids.length){
    steps.push(`ضع في الكأس: ${names(solids)} — واضغط بلطف بالمدق دون سحق قوي.`);
  }
  if(r.method==="Blended"){
    steps.push(`أضف إلى الخلاط: ${names(r.ingredients.filter(i=>i!==gas))} مع الثلج.`);
    steps.push("اخلط حتى يصبح القوام ناعماً ومتجانساً تماماً.");
  } else if(r.method==="Shaken"){
    steps.push(`أضف إلى الشيكر مع الثلج: ${names(liquids.filter(i=>i!==gas))}.`);
    steps.push("رجّ بقوة 12-15 ثانية حتى يبرد الشيكر من الخارج.");
    steps.push(`صفِّ المشروب في كأس ${r.glass}.`);
  } else if(r.method==="Stirred"){
    steps.push(`أضف إلى كأس الخلط مع الثلج: ${names(liquids.filter(i=>i!==gas))}.`);
    steps.push("حرّك بملعقة البار 30 ثانية بحركة دائرية هادئة.");
    steps.push(`صفِّ المشروب في كأس ${r.glass} المبرد.`);
  } else if(r.method==="Layered"){
    steps.push(`أضف الطبقة الأثقل أولاً: ${names(r.ingredients.slice(0,1))}.`);
    steps.push("صبّ كل طبقة تالية ببطء على ظهر ملعقة بار، من الأثقل إلى الأخف.");
    steps.push("لا تحرك — قدّم الطبقات كما هي.");
  } else { // Built
    steps.push(`أضف الثلج (${r.ice}) إلى كأس ${r.glass}.`);
    steps.push(`أضف: ${names(liquids.filter(i=>i!==gas))}.`);
  }
  if(gas && r.method!=="Blended"){
    steps.push(`أضف أخيراً ${gas.name} (${gas.amount} ${gas.unit}) ببطء على جانب الكأس.`);
    if(r.method!=="Layered") steps.push("حرّك مرة واحدة بلطف فقط.");
  }
  steps.push(`أضف التزيين: ${r.garnish} — وقدّم فوراً.`);
  return steps;
}
