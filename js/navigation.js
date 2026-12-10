// navigation.js — تنقل بسيط عبر الهاش
function baGo(view){ const h = "#/" + view; if(location.hash === h){ if(window.BAApp) BAApp.render(); } else location.hash = h; }
function baCurrentView(){ return (location.hash.replace("#/","")||"dashboard").split("?")[0]; }
function baSetActiveNav(){
  const v = baCurrentView();
  document.querySelectorAll("[data-nav]").forEach(a=>a.classList.toggle("active", a.dataset.nav===v));
}
window.addEventListener("hashchange", ()=>{ baSetActiveNav(); if(window.BAApp) BAApp.render(); });
