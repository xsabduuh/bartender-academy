// academy.js — عرض مصطلحات القاموس
function glossRows(q){
  const list = DATA.glossary.filter(g=>!q || (g.en+g.ar+g.fr+g.def_ar).toLowerCase().includes(q.toLowerCase()));
  return list.length? `<div class="grid g2">${list.map(g=>`<div class="card"><h3>${esc(g.en)} · ${esc(g.ar)}</h3><div style="color:var(--muted)">${esc(g.fr)} · ${esc(g.cat)}</div><p style="margin-top:6px">${esc(g.def_ar)}</p></div>`).join("")}</div>`:`<div class="empty">لا نتائج.</div>`;
}
