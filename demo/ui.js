"use strict";
const icons = {
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2c0-5 14-5 14 0v2m0-17q6 4 0 8m3 4q3 1 3 5"/>',
 folder:'<path d="M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM12 11v6m-3-3h6"/>',
 lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 trend:'<path d="M3 3v18h18M7 15l4-5 3 2 7-8m-6 0h6v6"/>',
 print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"/>',
 shield:'<path d="M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"/>',
 play:'<path d="M7 4.8a.8.8 0 0 1 1.2-.7l12 7.2a.8.8 0 0 1 0 1.4l-12 7.2A.8.8 0 0 1 7 19.2Z" fill="currentColor" stroke="none"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 adjust:'<path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2.3"/><circle cx="14" cy="17" r="2.3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.3 1.3m11.4 11.4L19 19M19 5l-1.3 1.3M6.3 17.7 5 19"/>',
 moon:'<path d="M20.9 14.3A9 9 0 0 1 9.7 3.1a9.1 9.1 0 1 0 11.2 11.2Z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3h.01"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 layers:'<path d="m12 3-10 5 10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 file:'<path d="M14 2H5v20h14V7l-5-5ZM14 2v6h5M9 12h6M9 16h4"/>',
 pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 stars:'<path d="M9 3q0 9-7 9 7 0 7 9 0-9 7-9-7 0-7-9Zm9 0v6m-3-3h6m-2 10v5m-2.5-2.5h5"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M9 4l1-2h4l1 2 2 1 2.5-.3L22 9l-1.6 2v2l1.6 2-2.5 4.3L17 19l-2 1-1 2h-4l-1-2-2-1-2.5.3L2 15l1.6-2v-2L2 9l2.5-4.3L7 5Z"/>',
 external:'<path d="M14 3h7v7M21 3 10 14M10 5H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6"/>',
 shuffle:'<path d="M3 6h3q2 0 4 3l4 6q2 3 4 3h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3"/>',
 scan:'<path d="M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4m0 8v4q0 1-1 1h-4m-8 0H4q-1 0-1-1v-4m0-4h18M8 8h8m-8 8h5"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 alert:'<path d="M11 4q1-2 2 0l9 16H2ZM12 10v4m0 3v.1"/>',
 cao:'<path d="M12 20V4m-6 6 6-6 6 6"/>',
 thap:'<path d="M12 4v16m-6-6 6 6 6-6"/>'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</svg>`;

document.querySelectorAll("[data-icon]").forEach(el => { el.outerHTML = icon(el.dataset.icon); });

const $ = (id) => document.getElementById(id);
function theme(dark) {
 document.documentElement.dataset.theme=dark?"dark":"light";
 $("theme").title=dark?"Dùng nền sáng":"Dùng nền tối";
 $("theme").setAttribute("aria-label",$("theme").title);
 $("theme").innerHTML=icon(dark?"sun":"moon");
}
theme(document.documentElement.dataset.theme === "dark");
$("theme").onclick = () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  theme(dark);
  try { localStorage.setItem("HI26.theme", dark ? "dark" : "light"); } catch {}
};
