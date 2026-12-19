"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = (x, digits=1) => x.toLocaleString("vi-VN",{maximumFractionDigits:digits});
const pct = (n, total) => fmt(n*100/total)+"%";
const sum = xs => xs.reduce((a,b) => a+b,0);
const mean = xs => sum(xs)/xs.length;
const colors = ["var(--graph)","var(--lilac)","var(--track)"];
const tones = ["var(--teal)","var(--blue)","var(--purple)","var(--orange)"];
const groups = {binh_thuong:"Trong khoảng",theo_doi:"Lệch ít",kham_som:"Lệch nhiều"};
const statusName = {cao:"Cao",thap:"Thấp",trong_khoang:"Trong khoảng"};
const icons = {
 compare:'<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.3 1.3m11.4 11.4L19 19M19 5l-1.3 1.3M6.3 17.7 5 19"/>',
 moon:'<path d="M20.9 14.3A9 9 0 0 1 9.7 3.1a9.1 9.1 0 1 0 11.2 11.2Z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3h.01"/>',
 book:'<path d="M12 6Q8 3 2.5 5v14q5.5-2 9.5 1 4-3 9.5-1V5Q16 3 12 6Zm0 0v14"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 next:'<path d="m9 6 6 6-6 6"/>',
 prev:'<path d="m15 6-6 6 6 6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 layers:'<path d="m12 3-10 5 10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 filter:'<path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2.3"/><circle cx="14" cy="17" r="2.3"/>',
 overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 panels:'<path d="M14 2H5v20h14V7l-5-5ZM14 2v6h5M9 12h6M9 16h4"/>',
 stability:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 download:'<path d="M12 3v12M7 10l5 5 5-5M4 16v4h16v-4"/>',
 pass:'<path d="M12 2 3.5 5.5V11c0 5.2 3.5 8.6 8.5 11 5-2.4 8.5-5.8 8.5-11V5.5L12 2Z"/><path d="m8 12 2.7 2.7L16 9.5"/>',
 llm:'<path d="M9 3q0 9-7 9 7 0 7 9 0-9 7-9-7 0-7-9Zm9 0v6m-3-3h6m-2 10v5m-2.5-2.5h5"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</svg>`;
function stat(i, title, num, detail, key, ratio=null, times=null) {
 let graph="";
 if(ratio!==null) graph=`<svg class="micro" aria-hidden="true" viewBox="0 0 52 52">
  <circle cx="26" cy="26" r="21" stroke="var(--track)"/>
  ${ratio>0?`<circle class="progress" cx="26" cy="26" r="21" pathLength="100" stroke-dasharray="${ratio*100} 100"/>`:""}
 </svg>`;
 if(times) {
    const hist=Array(13).fill(0), hi=Math.max(...times), lo=Math.min(...times);
    for(const t of times)hist[Math.min(12,Math.floor(13*(t-lo)/(hi-lo||1)))]++;
    graph=`<svg class="micro hist" role="img" aria-label="Phân bố thời gian từ ${fmt(lo,3)} đến ${fmt(hi,3)} giây" viewBox="0 0 65 40">${hist.map((v,k)=>{
       const h=37*v/Math.max(...hist);
       return `<rect x="${5*k}" y="${39-h}" width="3.7" height="${h}" rx="1.7" fill="var(--tone)" opacity="${.4+.6*h/37}"/>`;
    }).join("")}</svg>`;
 }
 return `<div class="card stat" style="--tone:${tones[i]}"><h3><i>${icon(key)}</i>${title}
 ${page==="overview"?`<button class="metricInfo" aria-label="Giải thích chỉ số ${title}" data-guide>${icon("info")}</button>`:""}</h3>
 <div class="num">${num}</div><small>${detail}</small>${graph}</div>`;
}
const dot = c => `<i class="dot" style="--c:${c}"></i>`;
const opt = (key,name,current) => `<option value="${esc(key)}" ${key===current?"selected":""}>${esc(name)}</option>`;
let db, ids, model="qwen2.5:3b", page="overview", config="full", repeat=1;
let matchConfig="constrained", matchFilter="", matchId="", attemptFilter=null;
let currentId="", filter="", query="", error="", stableId="";
const subset = () => ids.filter(id => !$("group").value || db.panels[id].overall_label===$("group").value);
const allowed = () => db.runs.filter(r=>r.model===model || r.config==="chi_mau");
const firstRuns = () => allowed().filter(r=>r.repeat===1);
const activeRun = () => allowed().find(r=>r.config===config && r.repeat===repeat);
const runLabel = r => db.names[r.config]+(r.repeat>1?" · Lần "+r.repeat:"");
const selectedRows = (run,selection) => selection.map(id=>run.records[id]);
const outcome = row => !row.pass?"Không đạt":row.template?"Mẫu cố định":"LLM đạt";
const tone = row => !row.pass?"var(--red)":row.template?"var(--purple)":"var(--blue)";
function metrics(run, selection) {
 const rows=selectedRows(run,selection);
 const passed=rows.filter(x=>x.pass).length;
 const llm=rows.filter(x=>x.pass && !x.template).length;
 const seconds=rows.map(x=>x.seconds).sort((a,b)=>a-b);
 const quantile=q=>{
    const pos=q*(rows.length-1), i=Math.floor(pos);
    return seconds[i]+(seconds[Math.ceil(pos)]-seconds[i])*(pos-i);
 };
 const counts=Object.fromEntries(Object.keys(db.errors).map(key=>[key,rows.filter(x=>x.errors.some(v=>v.type===key)).length]));
 return {n:rows.length,passed,llm,fixed:passed-llm,seconds:mean(seconds),p50:quantile(.5),p95:quantile(.95),counts};
}
function overview(selection) {
 const all=firstRuns().map(run=>({run,...metrics(run,selection)}));
 const m=all.find(x=>x.run.config===config);
 const {n,passed,llm,fixed}=m;
 const time=x=>fmt(x,x<.1?3:1);
 const attempts=selectedRows(m.run,selection).map(x=>x.attempts);
 const bins=[...new Set(attempts)].sort((a,b)=>a-b);
 let start=0;
 const slices=bins.map(k=>{
   const value=attempts.filter(x=>x===k).length;
   const color=["var(--lilac)","var(--graph)","var(--aqua)","var(--honey)"][k] || "#546784";
   const from=start;
   start+=value*100/n;
   return {from,len:start-from,color,value,k};
 });
 const topErrors=Object.keys(db.errors).slice(0,6);
 const intervals=m=>{
    const p=m.passed/m.n,z=1.96,d=1+z*z/m.n;
    const mid=(p+z*z/(2*m.n))/d;
    const h=z*Math.sqrt(p*(1-p)/m.n+z*z/(4*m.n*m.n))/d;
    return fmt(Math.max(0,mid-h)*100)+"–"+fmt(Math.min(1,mid+h)*100)+"%";
 };
 $("view").innerHTML=`
 <div class="metrics">
 ${stat(0,"Qua kiểm chứng",pct(passed,n),`${passed}/${n} · KTC ${intervals(m)}`,"pass",passed/n)}
 ${stat(1,"LLM tự đạt",pct(llm,n),`${llm}/${n} phiếu LLM tự đạt`,"llm",llm/n)}
 ${stat(2,"Mẫu cố định",pct(fixed,n),`${fixed}/${n} phiếu dùng mẫu`,"layers",fixed/n)}
 ${stat(3,"Thời gian TB",time(m.seconds)+" <span>giây</span>",`P95 · ${time(m.p95)} giây`,"time",null,selectedRows(m.run,selection).map(x=>x.seconds))}
 </div>
 <div class="charts">
  <section class="card pad">
    <div class="panel-title row"><div><h2>So sánh cấu hình</h2><p>Chọn một cấu hình để xem kết quả lần đầu.</p></div><button id="toCompare" class="quiet">${icon("compare")} 3B và 7B</button></div>
    <div class="legend"><span>${dot(colors[0])}LLM tự đạt</span><span>${dot(colors[1])}Mẫu cố định</span><span>${dot(colors[2])}Không đạt</span></div>
    <div class="series">${all.map(r=>`<button class="bar" data-config="${r.run.config}" aria-pressed="${r===m}" title="${r.llm} LLM tự đạt · ${r.fixed} dùng mẫu · ${n-r.passed} không đạt">
     <span>${db.names[r.run.config]}</span>
     <span class="track"><span style="background:${colors[0]};width:${r.llm*100/n}%"></span><span style="background:${colors[1]};width:${r.fixed*100/n}%"></span></span>
     <b>${pct(r.passed,n)}</b></button>`).join("")}
    <div class="axis">${[0,25,50,75,100].map(x=>`<span>${x}%</span>`).join("")}</div></div>
  </section>
  <section class="card pad">
    <div class="panel-title"><h2>Số lần sinh văn bản</h2><p>${db.names[config]} · ${n} phiếu</p></div>
    <div class="split">
    <div class="ring">
      <svg viewBox="0 0 188 188" aria-hidden="true">${slices.map(s=>{
        const gap=slices.length===1?0:Math.min(.8,s.len*.15);
        return `<circle data-slice="${s.k}" cx="94" cy="94" r="79" stroke="${s.color}" stroke-width="23" fill="none" pathLength="100" stroke-dasharray="${s.len-gap} 100" stroke-dashoffset="${-s.from-gap/2}"/>`;
      }).join("")}</svg>
      <div><b id="ringValue">${fmt(mean(attempts),2)}</b><small id="ringLabel">lần / phiếu</small></div>
    </div>
    <div>${slices.map(s=>`<button class="counts" data-attempts="${s.k}" title="Xem các phiếu có ${s.k} lần sinh"><span>${dot(s.color)}${s.k?s.k+" lần":"Không gọi LLM"}</span><b>${s.value} phiếu</b><span>${pct(s.value,n)}</span></button>`).join("")}</div>
    </div>
    <button id="openRun" class="link">Tra cứu từng phiếu ${icon("arrow")}</button>
  </section>
 </div>
 <section class="results card">
 <div class="pad panel-title"><h2>Lỗi nội dung theo cấu hình</h2><p>Chọn một ô để xem các phiếu có lỗi. Mỗi phiếu có thể mắc nhiều loại lỗi.</p></div>
 <div class="scroll"><table><thead><tr><th>Cấu hình</th>${topErrors.map(k=>`<th>${db.errors[k]}</th>`).join("")}</tr></thead><tbody>
 ${all.map(r=>`<tr class="${r===m?"active":""}"><td><button class="quiet" data-open="${r.run.config}">${runLabel(r.run)}</button></td>
 ${topErrors.map(key=>`<td>${r.counts[key]?`<button class="quiet" style="--intensity:${5+14*r.counts[key]/n}%" data-open="${r.run.config}" data-error="${key}" aria-label="${runLabel(r.run)}, ${db.errors[key]}, ${r.counts[key]} phiếu">${r.counts[key]}</button>`:'<span class="muted">0</span>'}</td>`).join("")}</tr>`).join("")}
 </tbody></table></div></section>`;
 document.querySelectorAll("[data-config]").forEach(b=>b.onclick=()=>{
   config=b.dataset.config;
   render();
   document.querySelector('[data-config="'+config+'"]').focus({preventScroll:true});
 });
 document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openRun(b.dataset.open,1,"",b.dataset.error));
 $("openRun").onclick=()=>openRun(config);
 $("toCompare").onclick=()=>{
   matchConfig=commonConfigs.includes(config)?config:"constrained";
   matchFilter="";go("compare");
 };
 document.querySelectorAll("[data-attempts]").forEach(button=>{
   const k=Number(button.dataset.attempts);
   const highlight=on=>{
     document.querySelectorAll("[data-slice]").forEach(c=>c.style.opacity=on&&Number(c.dataset.slice)!==k ? .28 : 1);
     $("ringValue").textContent=on?pct(slices.find(s=>s.k===k).value,n):fmt(mean(attempts),2);
     $("ringLabel").textContent=on?k+" lần sinh":"lần / phiếu";
   };
   button.onpointerenter=button.onfocus=()=>highlight(true);
   button.onpointerleave=button.onblur=()=>highlight(false);
   button.onclick=()=>openRun(config,1,"","",k);
   const arc=document.querySelector('[data-slice="'+k+'"]');
   arc.onpointerenter=()=>highlight(true);
   arc.onpointerleave=()=>highlight(false);
   arc.onclick=()=>button.click();
 });
}

function openRun(key,iteration=1,id="",issue="",attempts=null) {
 attemptFilter=attempts;
 config=key; repeat=iteration; currentId=id; error=issue;
 query=filter="";
 go("panels");
}
function panels() {
 $("view").innerHTML=`<div class="inline filters">
   <select id="run" aria-label="Cấu hình và lần chạy">${allowed().map(r=>opt(db.runs.indexOf(r),runLabel(r),db.runs.indexOf(activeRun()))).join("")}</select>
   <select id="outcome" aria-label="Kết quả">${["","LLM đạt","Mẫu cố định","Không đạt"].map(key=>opt(key,key||"Mọi kết quả",filter)).join("")}</select>
   <select id="error" aria-label="Loại lỗi">${opt("","Mọi loại lỗi",error)}${Object.entries(db.errors).map(([k,v])=>opt(k,v,error)).join("")}</select>
   <input id="query" type="search" aria-label="Tìm mã phiếu hoặc chỉ số" placeholder="Tìm mã phiếu, chỉ số…" value="${esc(query)}">
   ${attemptFilter===null?"":`<button id="attemptFilter" title="Bỏ lọc số lần sinh">${attemptFilter} lần sinh ${icon("close")}</button>`}<button class="quiet" id="reset">Xóa lọc</button>
 </div><div class="panels"><div class="card"><h3 id="found" style="padding:16px 16px 4px" aria-live="polite"></h3><div id="list"></div></div>
 <section id="detail" class="card pad"></section></div>`;
 $("run").onchange=e=>{
    const r=db.runs[Number(e.target.value)];
    config=r.config;repeat=r.repeat;attemptFilter=null;panels();
 };
 $("outcome").onchange=e=>{filter=e.target.value;showList()};
 $("error").onchange=e=>{error=e.target.value;showList()};
 $("query").oninput=e=>{query=e.target.value;showList()};
 if($("attemptFilter"))$("attemptFilter").onclick=()=>{attemptFilter=null;panels()};
 $("reset").onclick=()=>{attemptFilter=null;$("group").value=filter=error=query="";render()};
 showList();
}
const normalize=s=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d");
function matched() {
 const run=activeRun(), q=normalize(query.trim());
 return subset().filter(id=>{
    const row=run.records[id];
    return (attemptFilter===null || row.attempts===attemptFilter) && (!filter || filter===outcome(row)) && (!error || row.errors.some(e=>e.type===error))
       && (!q || normalize(id).includes(q) || db.panels[id].findings.some(f=>normalize(f.code+" "+f.name_vi).includes(q)));
 });
}
function showList() {
 const list=matched(), run=activeRun();
 $("found").textContent=list.length+" phiếu";
 if(!list.includes(currentId)) currentId=list[0]||"";
 $("list").innerHTML=list.map(id=>`<button data-id="${esc(id)}">${esc(id)}<small style="color:${tone(run.records[id])}">${outcome(run.records[id])}</small></button>`).join("");
 $("list").querySelectorAll("button").forEach(b=>b.onclick=()=>{currentId=b.dataset.id;detail()});
 detail();
 const active=$("list").querySelector(".active");
 if(active) {
    $("list").scrollTop=active.offsetTop-$("list").offsetTop;
    $("list").scrollLeft=active.offsetLeft-$("list").offsetLeft;
 }
}
function outputText(out) {
 if (!out || !Array.isArray(out.items)) return "<p>Không có đầu ra đúng cấu trúc.</p>";
 return out.items.map(item=>`<div class="item"><strong>${esc(item?.code)} · ${esc(item?.plain_name)}</strong> <small>${esc(statusName[item?.status]||item?.status)}</small><p>${esc(item?.explanation)}</p></div>`).join("")+
   `<div class="item"><strong>Câu kết</strong><p>${esc(out.closing)}</p></div>`;
}
function detail() {
 if(!currentId) {
   $("detail").innerHTML='<p class="empty">Không có phiếu phù hợp. Hãy đổi hoặc xóa bộ lọc.</p>';
   return;
 }
 $("list").querySelectorAll("button").forEach(b=>{b.classList.toggle("active",b.dataset.id===currentId);b.setAttribute("aria-pressed",b.dataset.id===currentId)});
 const run=activeRun(), row=run.records[currentId], p=db.panels[currentId];
 const values=f=>esc(fmt(f.value,4)+" "+f.unit);
 const range=f=>{
    const position=Math.max(2,Math.min(98,20+60*(f.value-f.low)/(f.high-f.low)));
    return `<div class="range" aria-hidden="true"><i style="--x:${position}%;--tone:var(--${f.direction==="trong_khoang"?"teal":"red"})"></i></div>`;
 };
 const problems=Object.keys(db.errors).filter(key=>row.errors.some(e=>e.type===key));
 $("detail").innerHTML=`<div class="row"><h2>${esc(currentId)} <span class="status" style="--tone:${tone(row)}">${outcome(row)}</span></h2><small>${row.attempts} lần sinh · ${fmt(row.seconds,3)} giây</small></div>
 <p style="margin:8px 0 14px">${runLabel(run)} · ${groups[p.overall_label]} · ${p.abnormal_count} chỉ số ngoài khoảng · ${p.converted_count} quy đổi</p>
 ${problems.map(k=>`<span class="issue">${db.errors[k]} · ${esc([...new Set(row.errors.filter(e=>e.type===k).map(e=>e.code==="_closing"?"Câu kết":e.code||"Toàn phiếu"))].join(", "))}</span>`).join("")}
 <h3>Đối chiếu theo luật</h3><div class="scroll readings"><table><thead><tr><th>Chỉ số</th><th>Ghi trên phiếu</th><th>Đã chuẩn hóa</th><th>Khoảng tham chiếu</th><th>Trạng thái</th></tr></thead><tbody>
 ${p.findings.map(f=>`<tr><td><strong>${esc(f.code)}</strong><small>${esc(f.name_vi)}</small></td><td data-label="Giá trị gốc">${fmt(f.raw_value,4)} ${esc(f.raw_unit)}</td><td data-label="Chuẩn hóa">${values(f)}</td><td data-label="Khoảng">${fmt(f.low,4)} – ${fmt(f.high,4)}${range(f)}</td><td style="color:${f.direction==="trong_khoang"?"var(--teal)":"var(--red)"}">${statusName[f.direction]}</td></tr>`).join("")}
 </tbody></table></div>
 <details><summary>Đầu ra cuối · ${row.template?"Mẫu cố định":"Mô hình"}</summary>
 <p class="warning">Văn bản thực nghiệm có thể chứa lỗi. Không sử dụng để chẩn đoán hoặc điều trị.</p>
 ${outputText(row.output)}</details>
 ${row.rejected?`<details><summary>Bản sinh bị loại gần nhất</summary><p class="warning">Đây là nội dung bị bộ kiểm chứng từ chối.</p>${outputText(row.rejected)}</details>`:""}`;
}

function repeated() {return db.runs.filter(r=>r.config==="constrained" && r.model==="qwen2.5:3b")}
function stability(selection) {
 const runs=repeated(), n=selection.length;
 const totals=selection.map(id=>runs.filter(r=>r.records[id].pass).length);
 const yes=totals.filter(x=>x===runs.length).length, no=totals.filter(x=>!x).length, mixed=n-yes-no;
 const rates=runs.map(r=>metrics(r,selection).passed*100/n);
 const sd=Math.sqrt(sum(rates.map(x=>(x-mean(rates))**2))/(rates.length-1));
 const palette=["#008579","#c44459","#ffdb83"];
 if(!selection.includes(stableId)) stableId=selection[totals.findIndex(x=>x && x<runs.length)]||selection[0];
 $("view").innerHTML=`<div class="metrics">
 ${stat(0,"Luôn đạt",yes,pct(yes,n)+" số phiếu","pass",yes/n)}
 ${stat(1,"Luôn trượt",no,pct(no,n)+" số phiếu","panels",no/n)}
 ${stat(2,"Thay đổi",mixed,pct(mixed,n)+" số phiếu","stability",mixed/n)}
 ${stat(3,"Tỷ lệ đạt TB",fmt(mean(rates))+"%","Độ lệch chuẩn "+fmt(sd)+" điểm %","llm",mean(rates)/100)}
 </div><section class="card pad"><div class="panel-title"><h2>Kết quả qua từng lần chạy</h2><p>Mỗi ô là số lần một phiếu qua kiểm chứng. Chọn ô để đối chiếu.</p></div>
 <div class="legend">${["Luôn đạt","Luôn trượt","Thay đổi"].map((s,i)=>`<span>${dot(palette[i])}${s}</span>`).join("")}</div>
 <div id="heat">${selection.map((id,i)=>{
   const t=totals[i], k=t===runs.length?0:t===0?1:2;
   return `<button data-key="${esc(id)}" class="${k===2?"mixed":""}" style="--tone:${palette[k]}" title="${esc(id)} · ${t}/${runs.length}" aria-label="${esc(id)}, đạt ${t} lần">${t}</button>`;
 }).join("")}</div><div id="repeat"></div></section>`;
 const display=()=>{
    $("heat").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.key===stableId));
    $("repeat").innerHTML=`<h3>${esc(stableId)} · ${groups[db.panels[stableId].overall_label]}</h3><div class="inline">${runs.map((r,i)=>{
      const x=r.records[stableId];
      return `<button data-repeat="${r.repeat}">Lần ${r.repeat}<strong style="color:${tone(x)}">${outcome(x)} ↗</strong><small>Cả nhóm đạt ${fmt(rates[i])}%</small></button>`;
    }).join("")}</div>`;
    $("repeat").querySelectorAll("button").forEach(b=>b.onclick=()=>{model="qwen2.5:3b";openRun("constrained",Number(b.dataset.repeat),stableId)});
 };
 $("heat").querySelectorAll("button").forEach(b=>b.onclick=()=>{stableId=b.dataset.key;display()});
 display();
}

const commonConfigs=["baseline","constrained","full"];
const bucketNames={both:"Cả hai tự đạt",only3:"Chỉ 3B tự đạt",only7:"Chỉ 7B tự đạt",neither:"Cả hai chưa tự đạt"};
const generated=row=>row.pass&&!row.template;
function pairedRows(selection) {
 const runs=["3b","7b"].map(size=>db.runs.find(r=>r.model==="qwen2.5:"+size && r.config===matchConfig && r.repeat===1));
 const pairs=selection.map(id=>{
   const [a,b]=runs.map(run=>run.records[id]);
   const bucket=generated(a)?(generated(b)?"both":"only3"):(generated(b)?"only7":"neither");
   return {id,a,b,bucket};
 });
 return {runs,pairs};
}

function compare(selection) {
 const {runs,pairs}=pairedRows(selection), n=pairs.length;
 const series=runs.map(r=>metrics(r,selection));
 const sum3=series[0],sum7=series[1];
 const delta=Math.abs(sum7.llm-sum3.llm);
 const benefit=delta?`<b>${sum7.llm>sum3.llm?"7B":"3B"} tự đạt nhiều hơn ${delta} phiếu</b> (${fmt(100*delta/n)} điểm phần trăm).`:"Hai mô hình có cùng tỷ lệ tự đạt.";
 const byTime=series[0].seconds<series[1].seconds?"3B":"7B";
 const compareLine=(name,values,limit,format)=>`<div class="ratio-row"><h3>${name}</h3>
   ${values.map((v,i)=>`<div><b>${format(v)}</b><div class="track"><span style="background:var(--${i?"lilac":"graph"});width:${limit?v*100/limit:0}%"></span></div></div>`).join("")}
 </div>`;
 const counts=Object.fromEntries(Object.keys(bucketNames).map(k=>[k,pairs.filter(p=>p.bucket===k).length]));
 if(!counts[matchFilter]) matchFilter=["only7","only3","both","neither"].find(k=>counts[k]);
 $("view").innerHTML=`
 <div class="compare-layout">
  <section class="card pad">
    <h2>Kết quả trên cùng ${n} phiếu</h2><p class="muted">${db.names[matchConfig]} · Lần chạy đầu</p>
    <div class="matchHead"><span>Chỉ số</span><b>${dot("var(--graph)")}Qwen2.5 3B</b><b>${dot("var(--lilac)")}Qwen2.5 7B</b></div>
    ${compareLine("Qua kiểm chứng",series.map(m=>m.passed),n,v=>pct(v,n))}
    ${compareLine("LLM tự đạt",series.map(m=>m.llm),n,v=>pct(v,n))}
    ${compareLine("Mẫu cố định",series.map(m=>m.fixed),n,v=>pct(v,n))}
    ${compareLine("Trấn an sai",series.map(m=>m.counts.false_reassurance),n,v=>pct(v,n))}
    ${compareLine("Thời gian TB",series.map(m=>m.seconds),Math.max(...series.map(m=>m.seconds)),v=>fmt(v)+" giây")}
    <p class="recap">${benefit} ${byTime} xử lý nhanh hơn trung bình <b>${fmt(Math.abs(sum7.seconds-sum3.seconds))} giây/phiếu</b>.</p>
  </section>
  <section class="card pad">
    <div class="panel-title"><h2>Đối chiếu từng cặp</h2><p>Chỉ tính bản do mô hình tự viết và đạt kiểm chứng. Chọn nhóm để xem từng phiếu.</p></div>
    <div class="distribution" aria-hidden="true">${Object.values(counts).map((value,i)=>`<i style="width:${100*value/n}%;background:var(--${["teal","graph","lilac","red"][i]})"></i>`).join("")}</div>
    <div class="paired">${Object.entries(bucketNames).map(([key,label],i)=>`<button data-bucket="${key}" style="--tone:var(--${["teal","blue","purple","red"][i]})" ${counts[key]?"":"disabled"}><b>${counts[key]}</b><span>${label}<small>${pct(counts[key],n)} số phiếu</small></span>${icon("next")}</button>`).join("")}</div>
  </section>
 </div>
 <section class="pair-detail card pad" id="pairedDetail"></section>`;
 function displayPair(){
    document.querySelectorAll("[data-bucket]").forEach(b=>b.setAttribute("aria-pressed",matchFilter===b.dataset.bucket));
    const rows=pairs.filter(p=>p.bucket===matchFilter);
    let idx=rows.findIndex(p=>p.id===matchId);
    if(idx<0) idx=0;
    const {id,a,b}=rows[idx];
    matchId=id;
    const panel=db.panels[id];
    const side=(row,size)=>{
       const keys=Object.keys(db.errors).filter(k=>row.errors.some(e=>e.type===k));
       return `<div class="side"><div class="row"><strong>${dot(size==="3B"?"var(--graph)":"var(--lilac)")}Qwen2.5 ${size}</strong><span class="status" style="--tone:${tone(row)}">${outcome(row)}</span><small>${row.attempts} lần sinh · ${fmt(row.seconds)} giây</small></div>
       ${keys.map(key=>`<span class="issue">${db.errors[key]}</span>`).join("")}
       </div>`;
    };
    $("pairedDetail").innerHTML=`
      <div class="row"><div><h2>${bucketNames[matchFilter]}</h2><small>${groups[panel.overall_label]} · ${panel.findings.length} chỉ số · ${panel.abnormal_count} ngoài khoảng</small></div>
      <div class="numbers"><small>${idx+1} / ${rows.length}</small>
      <button id="prevPair" aria-label="Phiếu trước" ${idx?"":"disabled"}>${icon("prev")}</button>
      <select id="pairId" aria-label="Mã phiếu">${rows.map(p=>opt(p.id,p.id,id)).join("")}</select>
      <button id="nextPair" aria-label="Phiếu tiếp theo" ${idx===rows.length-1?"disabled":""}>${icon("next")}</button></div></div>
      <div class="compare-sides">${side(a,"3B")}${side(b,"7B")}</div>
      <details id="inspect"><summary>Đọc hai bản diễn giải của ${esc(id)}</summary>
      <p class="warning">Văn bản thực nghiệm có thể chứa lỗi. Không sử dụng để chẩn đoán hoặc điều trị.</p>
      <div class="compare-sides">${[a,b].map((row,i)=>`<div class="side"><h3>Qwen2.5 ${i?"7B":"3B"} · ${outcome(row)}</h3>${outputText(row.output)}</div>`).join("")}</div></details>
      <div class="compare-sides"><button class="link" id="detail3">Xem phiếu 3B ${icon("arrow")}</button><button class="link" id="detail7">Xem phiếu 7B ${icon("arrow")}</button></div>`;
    const jump=(id,target)=>{
       const expanded=$("inspect").open;
       matchId=id;displayPair();$("inspect").open=expanded;$(target).focus({preventScroll:true});
    };
    $("pairId").onchange=e=>jump(e.target.value,"pairId");
    $("prevPair").onclick=()=>jump(rows[idx-1].id,"prevPair");
    $("nextPair").onclick=()=>jump(rows[idx+1].id,"nextPair");
    for(const size of ["3","7"])$("detail"+size).onclick=()=>{
      model="qwen2.5:"+size+"b";openRun(matchConfig,1,id);
    };
 }
 document.querySelectorAll("[data-bucket]").forEach(b=>b.onclick=()=>{
   matchFilter=b.dataset.bucket;displayPair();
   $("pairedDetail").scrollIntoView({block:"nearest"});
 });
 displayPair();
}

function csv() {
 const selection=subset(), run=activeRun();
 let rows;
 if(page==="overview") {
   rows=[["config","model","run","n","passed","llm_passed","template","mean_sec","p50_sec","p95_sec",...Object.keys(db.errors)]];
   firstRuns().forEach(r=>{
     const m=metrics(r,selection);
     rows.push([r.config,r.model,r.repeat,m.n,m.passed,m.llm,m.fixed,m.seconds,m.p50,m.p95,...Object.values(m.counts)]);
   });
 } else if(page==="compare"){
   const {pairs}=pairedRows(selection);
   rows=[["panel_id","group","config","pair_result","selected_group","3b_pass","7b_pass","3b_template","7b_template","3b_seconds","7b_seconds","3b_errors","7b_errors"]];
   const errors=row=>[...new Set(row.errors.map(e=>e.type))].join("|");
   pairs.forEach(({id,bucket,a,b})=>rows.push([id,db.panels[id].overall_label,matchConfig,bucket,
      bucket===matchFilter,a.pass,b.pass,a.template,b.template,a.seconds,b.seconds,errors(a),errors(b)]));
 } else if(page==="panels") {
   rows=[["panel_id","group","config","model","run","passed","used_template","attempts","seconds","errors"]];
   matched().forEach(id=>{
     const x=run.records[id];
     rows.push([id,db.panels[id].overall_label,config,run.model,repeat,x.pass,x.template,x.attempts,x.seconds,[...new Set(x.errors.map(e=>e.type))].join("|")]);
   });
 } else {
   const runs=repeated();
   rows=[["panel_id","group",...runs.map(r=>"run_"+r.repeat)],...selection.map(id=>[id,db.panels[id].overall_label,...runs.map(r=>r.records[id].pass)])];
 }
 const quote=x=>'"'+String(x).replace(/^[=+@\-\s]/,"'$&").replaceAll('"','""')+'"';
 const data="\ufeff"+rows.map(r=>r.map(quote).join(",")).join("\r\n");
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));
 a.download="HI26-0013-"+page+".csv";
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
// Chiếu bề mặt lõm hai phía theo cột và chỉ tô phần hướng về người xem.
function bloodCell(radius, tilt, rotation) {
 const scale=2, size=2*Math.ceil(radius*scale+2);
 const plane=document.createElement("canvas");
 plane.width=plane.height=size;
 const ctx=plane.getContext("2d"), image=ctx.createImageData(size,size);
 const a=Math.cos(tilt), b=Math.sin(tilt), R=radius*scale;
 const lx=-.56*Math.cos(rotation)-.49*Math.sin(rotation);
 const ly=.56*Math.sin(rotation)-.49*Math.cos(rotation);
 // Ánh sáng khuếch tán, viền và phản chiếu trên hai mặt hồng cầu.
 for(let i=0;i<size;i++) {
   const x=(i+.5-size/2)/R;
   if(Math.abs(x)>=1)continue;
   const edge=Math.sqrt(1-x*x);
   for(const face of [-1,1]) {
     let previous=-1;
     const samples=Math.max(30,Math.ceil(edge*R*2.5));
     for(let j=0;j<=samples;j++){
       const t=(j/samples-.5)*Math.PI;
       const y=edge*Math.sin(t), u=x*x+y*y;
       const f=.19+2.05*u-1.14*u*u, h=Math.max(.00001,edge*Math.cos(t));
       const z=.51*face*h*f;
       const sy=Math.round(size/2+R*(a*y-b*z));
       if(previous===sy)continue;
       const slope=1.02*h*(2.05-2.28*u)-.51*f/h;
       const inv=1/Math.sqrt(1+slope*slope*u);
       const nx=-x*slope*inv, ny=(-y*slope*a-b*face)*inv, nz=(face*a-y*slope*b)*inv;
       const diffuse=nx*lx+ny*ly+nz*.67;
       const rim=Math.pow(Math.max(0,1-nz),3);
       const gloss=Math.pow(Math.max(0,(nx*lx+ny*ly+1.67*nz)/1.827),22);
       const light=Math.min(1,Math.max(0,.45+.44*diffuse-.18*y-.46*Math.exp(-u*5.5)));
       const sparkle=35*gloss+29*rim;
       const grain=3*Math.sin(112*x+123*y)*Math.cos(227*y-157*x);
       const red=129+178*light+sparkle+grain;
       const green=3+115*light*light+sparkle+grain;
       const blue=35+86*light*light+sparkle*.95+grain;
       if(previous<0)previous=sy;
       if(nz>-.02){
         for(let k=Math.min(previous,sy);k<=Math.max(previous,sy);k++){
           const offset=(k*size+i)*4;
           image.data[offset]=red;image.data[offset+1]=green;image.data[offset+2]=blue;
           image.data[offset+3]=255;
         }
       }
       previous=sy;
     }
   }
 }
 ctx.putImageData(image,0,0);
 return plane;
}

function drawArt() {
 const ctx=$("art").getContext("2d");
 if(!ctx)return;
 ctx.scale(2,2);
 // Các đường cong và chấm nền chỉ minh họa, tách khỏi số liệu biểu đồ.
 for(let i=0;i<32;i++) {
   ctx.beginPath();
   ctx.moveTo(-5,205+i*3);
   ctx.bezierCurveTo(206,223-i*5,342,37+i*8,526,111+i*2);
   ctx.bezierCurveTo(641,162+i,673,95-i*3,748,98-i*4);
   ctx.strokeStyle="rgba(211,49,89,"+(.055+i*.0016)+")";
   ctx.lineWidth=.75;
   ctx.stroke();
 }
 function point(x,y,r,fill) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
 }
 for(let i=0;i<85;i++){
    const x=64+(i*137.8)%685, y=123+116*Math.sin(2.34*i);
    point(x,y,1.1+(i%5)*.35,i%3?"#ffffffad":"#ee77944d");
 }
 const cells=[
  [84,63,23,.9,-.35,4,.29],[245,238,50,.75,.62,6,.28],
  [521,22,43,.86,-.42,5,.43],[718,192,59,.6,.29,4,.45],
  [257,30,21,.7,-.18,1.4,.62],[470,204,25,1.13,.65,.8,.78],
  [174,137,46,1.16,.55,.25,.95],[610,128,56,.98,.78,0,1],
  [377,119,100,.9,-.52,0,1]
 ];
 for (const [x,y,r,tilt,rotation,blur,alpha] of cells) {
   const image=bloodCell(r,tilt,rotation);
   ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
   ctx.globalAlpha=alpha;ctx.filter=blur?"blur("+2*blur+"px)":"none";
   ctx.shadowColor="#bd0a3c26";ctx.shadowBlur=r*.44;ctx.shadowOffsetY=r*.25;
   ctx.drawImage(image,-image.width/4,-image.height/4,image.width/2,image.height/2);
   ctx.restore();
 }
 for(const [x,y,s] of [[108,195,5],[245,97,4],[521,106,5],[684,46,6],[313,205,4]]){
    ctx.beginPath();ctx.moveTo(x-s,y);ctx.lineTo(x+s,y);ctx.moveTo(x,y-s);ctx.lineTo(x,y+s);
    ctx.lineWidth=1.8;ctx.strokeStyle="#e97d99bb";ctx.stroke();
 }
}
function render() {
 const selection=subset(), n=selection.length;
 const readings=sum(selection.map(id=>db.panels[id].findings.length));
 $("title").textContent={overview:"Kết quả thực nghiệm CBC",panels:"Tra cứu phiếu tổng hợp",stability:"Độ ổn định theo phiếu",compare:"So sánh 3B và 7B"}[page];
 const meta=page==="stability"?["Qwen2.5 3B",`${n} phiếu × ${repeated().length} lượt`,"Nhãn + ràng buộc"]:
   [`${n} phiếu tổng hợp`,`${fmt(readings)} chỉ số`,page==="compare"?"Ghép theo mã phiếu":page==="overview"?db.names[config]:"Đối chiếu với luật"];
 $("subtitle").innerHTML=meta.map(label=>`<span>${esc(label)}</span>`).join("");
 document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current",b.dataset.page===page?"page":"false"));
 $("model").hidden=page==="stability"||page==="compare";
 $("comparison").hidden=page!=="compare";
 $("model").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.model===model));
 $("comparison").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.match===matchConfig));
 ({overview,panels,stability,compare})[page](selection);
 document.querySelectorAll("[data-guide]").forEach(b=>b.onclick=()=>$("help").showModal());
}
function go(next) {
 page=next;
 if(next==="overview"){repeat=1;attemptFilter=null;error=filter=query=""}
 render();window.scrollTo(0,0);
}
function theme(dark) {
 document.documentElement.dataset.theme=dark?"dark":"light";
 $("theme").title=dark?"Dùng nền sáng":"Dùng nền tối";
 $("theme").setAttribute("aria-label",$("theme").title);
 $("theme").innerHTML=icon(dark?"sun":"moon");
}
function tools() {
 let dark=false;
 try{dark=localStorage.getItem("HI26.theme")==="dark"}catch{}
 theme(dark);
 $("theme").onclick=()=>{
   dark=!dark;theme(dark);
   try{localStorage.setItem("HI26.theme",dark?"dark":"light")}catch{}
 };
 $("guide").innerHTML=icon("book");
 $("guide").onclick=()=>$("help").showModal();
 const close=$("help").querySelector(".close");
 close.innerHTML=icon("close");close.onclick=()=>$("help").close();
 $("help").onclick=e=>{if(e.target!==$("help"))return;
   const r=e.target.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$("help").close()};
 $("footicon").innerHTML=icon("info");
 $("group").insertAdjacentHTML("beforebegin",icon("filter"));
 $("group").insertAdjacentHTML("afterend",icon("down"));
 $("comparison").innerHTML=commonConfigs.map(k=>`<button data-match="${k}">${db.names[k]}</button>`).join("");
 $("comparison").querySelectorAll("button").forEach(b=>b.onclick=()=>{
   matchConfig=b.dataset.match;matchFilter="";render();
 });
}
async function init() {
 const bytes=Uint8Array.from(atob($("payload").textContent),c=>c.charCodeAt(0));
 const json=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
 db=await new Response(json).json();
 ids=Object.keys(db.panels).sort();
 $("payload").remove();
 tools();
 $("model").innerHTML=["3b","7b"].map(x=>`<button data-model="qwen2.5:${x}">Qwen2.5 ${x.toUpperCase()}</button>`).join("");
 $("model").querySelectorAll("button").forEach(b=>b.onclick=()=>{
   if(model===b.dataset.model) return;
   model=b.dataset.model;repeat=1;
   if(!activeRun()) config="full";
   error=filter="";attemptFilter=null;
   render();
 });
 $("group").onchange=render;
 document.querySelectorAll("nav button").forEach(b=>{
   b.insertAdjacentHTML("afterbegin",icon(b.dataset.page));
   b.onclick=()=>go(b.dataset.page);
 });
 $("download").insertAdjacentHTML("afterbegin",icon("download"));
 $("download").onclick=csv;
 $("download").disabled=false;
 render();
 requestAnimationFrame(drawArt);
}
init().catch(e=>{
 $("subtitle").textContent="Không đọc được dữ liệu. Hãy mở báo cáo bằng Chrome, Edge hoặc Firefox phiên bản mới.";
 console.error(e);
});
