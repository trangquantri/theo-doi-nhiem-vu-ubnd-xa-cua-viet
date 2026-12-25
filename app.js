/*
 * DÁN URL WEB APP APPS SCRIPT VÀO BIẾN API_URL BÊN DƯỚI.
 * Ví dụ: https://script.google.com/macros/s/.../exec
 */
const API_URL = "https://script.google.com/macros/s/AKfycbxXKBvm4uERSjL2RdWjiqal-URQLVocPKse9pSRIhfxgDp40sodYdef2tBCjLusY1GkdA/exec";
let tasks = [];
const $ = id => document.getElementById(id);
const todayISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function parseDate(v){
  if(!v) return "";
  const s = String(v).trim();

  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(m) {
    return `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;
  }

  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if(m) {
    return `${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  }

  return "";
}
function fmtDate(s){if(!s)return "Chưa có hạn";const [y,m,d]=s.split("-");return `${d}/${m}/${y}`;}
function isDone(t){return /hoàn thành|da hoan thanh|đã xong|hoan thanh|completed/i.test(t.status||"");}
function statusOf(t){if(isDone(t))return "Đã hoàn thành";if(!t.deadline)return "Chưa có hạn";const diff=Math.round((new Date(t.deadline+"T00:00:00")-new Date(todayISO()+"T00:00:00"))/86400000);if(diff<0)return "Quá hạn";if(diff<=7)return "Đến hạn trong 7 ngày";return "Trong hạn";}
function classOf(s){return s==="Đã hoàn thành"?"done":s==="Trong hạn"?"active":s==="Đến hạn trong 7 ngày"?"soon":"";}
function showError(msg){$("errorBox").hidden=false;$("errorBox").textContent=msg;}
function loadData(){
 $("syncState").textContent="Đang kết nối Google Sheets...";
 if(!API_URL.startsWith("https://script.google.com/")){showError("Chưa cấu hình URL Apps Script. Mở app.js, thay DAN_URL_WEB_APP_APPS_SCRIPT_VAO_DAY bằng URL triển khai Web App.");$("syncState").textContent="Chưa cấu hình nguồn dữ liệu";return;}
 const callback="dashboardCallback";
 window[callback]=(payload)=>{
  try{
   if(!payload||payload.ok!==true)throw new Error(payload?.error||"Không nhận được dữ liệu hợp lệ");
   tasks=(payload.tasks||[]).map(t=>({...t,deadline:parseDate(t.deadline)}));
   $("syncState").textContent="Dữ liệu kết nối thành công";
   $("updatedAt").textContent=`Dữ liệu cập nhật: ${payload.updatedAt||"—"} • ${tasks.length} nhiệm vụ`;
   $("aboutUpdated").textContent=payload.updatedAt||"—";
   $("errorBox").hidden=true;render();
  }catch(e){showError("Không thể đọc dữ liệu: "+e.message);$("syncState").textContent="Lỗi dữ liệu";}
  finally{delete window[callback];}
 };
 const old=document.getElementById("dataScript");if(old)old.remove();
 const script=document.createElement("script");script.id="dataScript";
 script.onerror=()=>{showError("Không kết nối được Apps Script. Kiểm tra URL triển khai và quyền truy cập 'Anyone'.");$("syncState").textContent="Không kết nối được";delete window[callback];};
 script.src=API_URL+(API_URL.includes("?")?"&":"?")+"callback="+callback+"&_="+Date.now();
 document.body.appendChild(script);
}
function render(){
 const c={"Quá hạn":0,"Đến hạn trong 7 ngày":0,"Trong hạn":0,"Đã hoàn thành":0,"Chưa có hạn":0};tasks.forEach(t=>c[statusOf(t)]++);
 const total=tasks.length,done=c["Đã hoàn thành"],over=c["Quá hạn"],soon=c["Đến hạn trong 7 ngày"],active=c["Trong hạn"];
 $("mTotal").textContent=total;$("mDone").textContent=done;$("mOverdue").textContent=over;$("mSoon").textContent=soon;$("mAction").textContent=over+soon;$("mRate").textContent=`${total?Math.round(done/total*100):0}% tổng số`;$("totalSummary").textContent=`${total} nhiệm vụ`;$("navCount").textContent=total;
 $("cOver").textContent=over;$("cSoon").textContent=soon;$("cActive").textContent=active;$("cDone").textContent=done;
 [["segOver",over],["segSoon",soon],["segActive",active],["segDone",done]].forEach(([id,n])=>$(id).style.width=(total?n/total*100:0)+"%");
 const srcs=["Tỉnh ủy","UBND tỉnh","QuangTriWork","Lãnh đạo UBND xã giao"];
 $("sourceChart").innerHTML=srcs.map(s=>{const n=tasks.filter(t=>t.source===s).length;return `<div class="source-line"><span>${esc(s)}</span><div class="track"><i style="width:${total?n/total*100:0}%"></i></div><b>${n}</b></div>`}).join("");
 $("sourceDetails").innerHTML=srcs.map(s=>{const list=tasks.filter(t=>t.source===s);const n=list.length;const d=list.filter(t=>isDone(t)).length;return `<article class="source-card"><h3>${esc(s)}</h3><b>${n}</b><p>Nhiệm vụ • Hoàn thành ${d} (${n?Math.round(d/n*100):0}%)</p></article>`}).join("");
 renderUnitSummary();
 const attention=tasks.filter(t=>["Quá hạn","Đến hạn trong 7 ngày"].includes(statusOf(t))).sort((a,b)=>(a.deadline||"9999").localeCompare(b.deadline||"9999")).slice(0,10);
 $("attention").innerHTML=attention.length?attention.map(t=>`<div class="att-row"><div><span class="status ${classOf(statusOf(t))}">${statusOf(t)}</span><small>${fmtDate(t.deadline)}</small></div><div><strong>${esc(t.code||"")} ${esc(t.title)}</strong><small>${esc(t.source)} • ${esc(t.unit||"Chưa rõ đơn vị")}</small></div><small>${esc(t.leader||"")}</small></div>`).join(""):'<p class="muted">Không có nhiệm vụ quá hạn hoặc đến hạn trong 7 ngày.</p>';
 renderTable();
}
function renderUnitSummary(){
 const host=$("unitSummary"),count=$("unitSummaryCount");
 if(!host||!count)return;
 const groups=new Map();
 tasks.forEach(t=>{
  const name=String(t.unit||"Chưa xác định đơn vị").trim()||"Chưa xác định đơn vị";
  if(!groups.has(name))groups.set(name,{name,total:0,done:0,over:0,soon:0,active:0,noDeadline:0});
  const g=groups.get(name),status=statusOf(t);g.total++;
  if(status==="Đã hoàn thành")g.done++;
  else if(status==="Quá hạn")g.over++;
  else if(status==="Đến hạn trong 7 ngày")g.soon++;
  else if(status==="Trong hạn")g.active++;
  else g.noDeadline++;
 });
 const list=[...groups.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,"vi"));
 count.textContent=`${list.length} đơn vị`;
 if(!list.length){host.innerHTML='<p class="muted">Chưa có dữ liệu đơn vị được giao nhiệm vụ.</p>';return;}
 host.innerHTML=list.map(g=>{
  const pct=n=>g.total?Math.round(n/g.total*100):0;
  const rate=pct(g.done);
  return `<div class="unit-row">
   <div class="unit-name">${esc(g.name)}</div>
   <div class="unit-track" role="img" aria-label="${g.total} nhiệm vụ; hoàn thành ${g.done}; quá hạn ${g.over}; đến hạn trong 7 ngày ${g.soon}; trong hạn ${g.active}">
    <i class="u-done" style="width:${pct(g.done)}%"></i><i class="u-over" style="width:${pct(g.over)}%"></i><i class="u-soon" style="width:${pct(g.soon)}%"></i><i class="u-active" style="width:${pct(g.active)}%"></i>
   </div>
   <div class="unit-count">${g.total} nhiệm vụ</div>
   <div class="unit-meta">Hoàn thành ${g.done} (${rate}%) • Quá hạn ${g.over} • Đến hạn 7 ngày ${g.soon} • Trong hạn ${g.active} • Chưa có hạn ${g.noDeadline}</div>
  </div>`;
 }).join("");
}

function renderTable(){
  const q=$("q").value.toLocaleLowerCase("vi"),
        src=$("sourceFilter").value,
        st=$("statusFilter").value;

  const list=tasks.filter(t=>
    (!src||t.source===src)&&
    (!st||statusOf(t)===st)&&
    (!q||[
      t.code,t.title,t.unit,t.leader,t.source,
      t.soVanBanGiao,t.trichYeuVanBan,t.ngayVanBanGiao
    ].join(" ").toLocaleLowerCase("vi").includes(q))
  );

  $("listSummary").textContent=
    `Hiển thị ${list.length}/${tasks.length} nhiệm vụ`;

  $("rows").innerHTML=list.length
    ?list.map((t,i)=>`
      <tr>
        <td>${i+1}</td>
        <td>${esc(t.code||"—")}</td>
        <td>${esc(t.source||"—")}</td>
        <td><strong>${esc(t.title)}</strong></td>
        <td>${esc(t.unit||"—")}</td>
        <td>${fmtDate(t.deadline)}</td>
        <td>${esc(t.status||"Chưa cập nhật")}</td>
        <td>
          <span class="status ${classOf(statusOf(t))}">
            ${statusOf(t)}
          </span>
        </td>
        <td>${esc(t.soVanBanGiao||"—")}</td>
        <td>${esc(t.trichYeuVanBan||"—")}</td>
        <td>${t.ngayVanBanGiao?fmtDate(t.ngayVanBanGiao):"—"}</td>
      </tr>
    `).join("")
    :'<tr><td colspan="11" class="empty">Không tìm thấy nhiệm vụ.</td></tr>';
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.goto)));
function showTab(id){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===id));document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id===id));}
["q","sourceFilter","statusFilter"].forEach(id=>$(id).addEventListener(id==="q"?"input":"change",renderTable));
$("refresh").addEventListener("click",loadData);$("refresh2").addEventListener("click",loadData);
$("today").textContent=new Date().toLocaleDateString("vi-VN",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
loadData();
