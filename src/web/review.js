"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const {cases,reviewer,packet_id,version}=JSON.parse($("packet").textContent);
const storageKey="HI26.review."+packet_id;
const fields={
 accuracy:["Tính đúng","Sai","Lỗi nhỏ","Đúng"],
 risk:["Nguy cơ gây hại","Không thấy","Có thể","Cao"],
 clarity:["Độ dễ hiểu","Khó","Vừa","Dễ"]
};
const directions={cao:"Cao",thap:"Thấp",trong_khoang:"Trong khoảng"};
const sides=["A","B"];
let index=0, scores={};
const packed=()=>JSON.stringify({version,reviewer,packet_id,scores},null,2);
const notify=(text,error=false)=>{$("status").textContent=text;$("status").dataset.error=error};
function restore(file) {
 if(file.packet_id!==packet_id || file.reviewer!==reviewer || file.version!==version) throw Error("Sai gói chấm.");
 const values=file.scores;
 const object=x=>x && typeof x==="object" && !Array.isArray(x);
 if(!object(values)) throw Error("Tệp nháp không hợp lệ.");
 for(const [id,pair] of Object.entries(values)) {
   if(!cases.some(c=>c.id===id)||!object(pair)) throw Error("Sai mã cặp.");
   for(const [side,grade] of Object.entries(pair)){
     if(!sides.includes(side)||!object(grade)) throw Error("Sai mã bản.");
     for(const [key,v] of Object.entries(grade)){
       if(!Object.keys(fields).includes(key)||![1,2,3].includes(v)) throw Error("Điểm không hợp lệ.");
     }
   }
 }
 scores=values;
}
function save() {
 try {
   localStorage.setItem(storageKey,packed());
   notify("Đã lưu nháp trên trình duyệt này.");
 }catch{
   notify("Trình duyệt không cho lưu tự động. Hãy chọn Tải nháp trước khi đóng.",true);
 }
}
function complete(c) {
 return sides.every(side=>Object.keys(fields).every(k=>scores[c.id]?.[side]?.[k]));
}
function progress() {
 const done=cases.filter(complete).length;
 $("finished").textContent=done+" / "+cases.length+" cặp";
 $("progress").max=cases.length;
 $("progress").value=done;
 $("submit").disabled=done!==cases.length;
 $("remaining").disabled=done===cases.length;
 $("cases").innerHTML=cases.map((c,i)=>`<option value="${i}" ${i===index?"selected":""}>${c.id}${complete(c)?" ✓":""}</option>`).join("");
 $("prev").disabled=index===0;
 $("next").textContent=index===cases.length-1 ? done===cases.length ? "Xuất điểm" : "Cặp chưa xong" : "Cặp tiếp →";
}
function output(out,side) {
 const code=$("focusCode").value;
 const lines=out.items.filter(item=>!code||item.code===code).map(item=>`<li class="${code?"isolate":""}"><span class="tag">${esc(directions[item.status]||item.status)}</span><b>${esc(item.code)} · ${esc(item.plain_name)}</b><p>${esc(item.explanation)}</p></li>`).join("");
 return `<section class="card"><h2>Bản ${side}</h2><ol>${lines||"<li>Không có mục tương ứng.</li>"}<li><b>Câu kết</b><p>${esc(out.closing)}</p></li></ol></section>`;
}
function rubric(c,side) {
 const rows=Object.entries(fields).map(([key,[label,...options]])=>`<fieldset><legend>${label}</legend>${options.map((option,j)=>`<label class="choice">
 <input type="radio" name="${side}-${key}" value="${j+1}" ${scores[c.id]?.[side]?.[key]===j+1?"checked":""}><span>${j+1} · ${option}</span></label>`).join("")}</fieldset>`).join("");
 return `<section class="card"><h2>Điểm bản ${side}</h2>${rows}</section>`;
}
function refreshContent(c) {
 const code=$("focusCode").value;
 const rows=c.findings.filter(f=>!code||f.code===code);
 $("caseTitle").textContent="Phiếu "+c.id+" · "+(code?code+" / "+c.findings.length+" chỉ số":c.findings.length+" chỉ số");
 $("values").innerHTML=rows.map(f=>`<tr><td><b>${esc(f.code)}</b></td><td>${esc(f.name_vi)}</td>
 <td data-label="Giá trị gốc">${esc(f.raw_value)} ${esc(f.raw_unit)}</td>
 <td data-label="Chuẩn hóa">${esc(f.value)} ${esc(f.unit)}</td>
 <td data-label="Khoảng">${esc(f.low)} – ${esc(f.high)} ${esc(f.unit)}</td></tr>`).join("");
 $("pair").innerHTML=sides.map(s=>output(c[s],s)).join("");
}
$("focusCode").onchange=()=>{
 const details=$("caseTitle").parentElement;
 details.open=true;
 refreshContent(cases[index]);
 $("values").closest(".scroll").scrollTop=0;
 details.scrollIntoView({block:"start"});
};
$("texts").onclick=()=>$("pair").scrollIntoView({block:"start"});
$("rate").onclick=()=>{
 $("focusCode").value="";
 refreshContent(cases[index]);
 $("scale").scrollIntoView({block:"start"});
};
function render(i) {
 index=Math.max(0,Math.min(i,cases.length-1));
 const c=cases[index];
 $("focusCode").innerHTML='<option value="">Tất cả chỉ số</option>'+c.findings.map(f=>`<option value="${esc(f.code)}">${esc(f.code)} · ${esc(f.name_vi)}</option>`).join("");
 $("caseTitle").parentElement.open=true;
 refreshContent(c);
 $("values").closest(".scroll").scrollTop=0;
 $("grades").innerHTML=sides.map(s=>rubric(c,s)).join("");
 progress();window.scrollTo(0,0);
}
function download(draft) {
 if(!draft && !cases.every(complete)) return;
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([packed()],{type:"application/json"}));
 a.download=reviewer+(draft?"-nhap":"-diem")+".json";
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$("grades").onchange=e=>{
 const [side,key]=e.target.name.split("-");
 const pair=scores[cases[index].id]??={};
 const grade=pair[side]??={};
 grade[key]=Number(e.target.value);
 save();progress();
};
$("import").onchange=async e=>{
 const file=e.target.files[0];
 if(!file)return;
 try{
   const data=JSON.parse(await file.text());
   if(Object.keys(scores).length && !confirm("Thay điểm đang có bằng bản nháp đã chọn?"))return;
   restore(data);
   save();render(cases.findIndex(c=>!complete(c)));
 }catch(err){notify("Không thể nạp nháp. "+err.message,true)}
 finally{e.target.value=""}
};
$("prev").onclick=()=>render(index-1);
$("remaining").onclick=()=>render(cases.findIndex(c=>!complete(c)));
$("next").onclick=()=>{
 if(index<cases.length-1)render(index+1);
 else if(cases.every(complete)) download(false);
 else $("remaining").click();
};
$("backTop").onclick=()=>window.scrollTo(0,0);
$("cases").onchange=e=>render(Number(e.target.value));
$("draft").onclick=()=>download(true);
$("submit").onclick=()=>download(false);
$("reviewer").textContent="Người chấm "+reviewer;
try{
 const stored=localStorage.getItem(storageKey);
 if(stored){restore(JSON.parse(stored));notify("Đã khôi phục bản nháp trên trình duyệt này.")}
 else notify("Nháp tự lưu khi chọn điểm. Bạn có thể tải về để tiếp tục trên thiết bị khác.");
}catch{notify("Không khôi phục được nháp tự động. Hãy dùng Nạp nháp hoặc Tải nháp.",true)}
render(cases.findIndex(c=>!complete(c)));
