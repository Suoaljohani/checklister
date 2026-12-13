"use client";
import {useEffect,useState} from "react";
import Image from "next/image";
import {MedcheckOcr} from "@/components/medcheck-ocr";
import {MedcheckScanner} from "@/components/medcheck-scanner";
import {parseScan,expiryStatus,daysLeft,needsAttention,demo,DEFAULT_ALERTS,type AlertDays,type Medication} from "@/lib/medcheck";

/** package_photo: undefined = keep what is stored, "" = remove, data URL = new photo. */
type Draft = Omit<Medication,"package_photo"> & { package_photo?: string; has_photo?: boolean };
type Audit = { id: number; at: string; action: string; medication_name: string; actor: string; changes: Record<string,unknown> };
const blank=():Draft=>({id:"",name:"",name_ar:"",brand:"",strength:"",barcode:"",indications:"",route:"",preparation:"",storage:"",after_opening:"",precautions:"",reference:"",high_alert:false,lasa:false,approved:false,updated_at:"",batches:[]});
const fields=[["name","Generic name / الاسم العلمي"],["name_ar","Arabic name / الاسم العربي"],["brand","Brand / التجاري"],["strength","Strength / التركيز"],["barcode","Barcode / الباركود"],["indications","Indications / دواعي الاستخدام"],["route","Route / طريقة الإعطاء"],["preparation","Preparation / التحضير"],["storage","Storage / التخزين"],["after_opening","After opening (reference only) / الصلاحية بعد الفتح"],["precautions","Precautions / الاحتياطات"],["reference","Approved reference / المرجع المعتمد"]] as const;
const riyadhNow=()=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Riyadh",dateStyle:"medium",timeStyle:"short"}).format(new Date());

/** Expiry report as A4 landscape pages, rendered by the browser (Arabic shaping included) and saved as PDF. */
async function exportPdf(items:Draft[],alerts:AlertDays){
 const rows=items.flatMap(m=>m.batches.map(b=>({m,b,d:daysLeft(b.expiry)}))).sort((x,y)=>(x.d??99999)-(y.d??99999));
 const [{toPng},{jsPDF}]=await Promise.all([import("html-to-image"),import("jspdf")]);
 const pdf=new jsPDF({orientation:"landscape",unit:"mm",format:"a4",compress:true});
 const per=18,pages=Math.max(1,Math.ceil(rows.length/per));
 const cell=(tag:string,text:string,style="")=>{const el=document.createElement(tag);el.textContent=text;el.setAttribute("style","border:1px solid #999;padding:4px 6px;text-align:start;"+style);return el};
 for(let p=0;p<pages;p++){
  const page=document.createElement("div");
  // The off-screen offset lives on a wrapper: html-to-image copies the captured node's own styles, so an offset there renders a blank page.
  const holder=document.createElement("div");holder.setAttribute("style","position:fixed;left:-20000px;top:0;pointer-events:none");
  page.setAttribute("style","position:relative;width:1123px;height:794px;padding:28px 32px;background:#fff;color:#111;font:13px/1.35 system-ui,'Segoe UI',Tahoma,sans-serif;box-sizing:border-box");
  const h=document.createElement("div");h.setAttribute("style","display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:10px");
  const t=document.createElement("div");const t1=document.createElement("div");t1.textContent="Smart ED · Medication expiry report";t1.setAttribute("style","font-size:20px;font-weight:700");const t2=document.createElement("div");t2.textContent="تقرير صلاحية الأدوية";t2.setAttribute("style","font-size:16px;direction:rtl;text-align:left");t.append(t1,t2);
  const meta=document.createElement("div");meta.setAttribute("style","text-align:right;font-size:12px");meta.textContent=`Generated ${riyadhNow()} (Riyadh) · Alerts: urgent ≤${alerts.urgent} d, near ≤${alerts.near} d, monitor ≤${alerts.monitor} d · Page ${p+1}/${pages}`;
  h.append(t,meta);page.append(h);
  const table=document.createElement("table");table.setAttribute("style","width:100%;border-collapse:collapse;font-size:12px");
  const head=document.createElement("tr");for(const c of ["Medication","Strength","Barcode","Lot","Expiry","Days","Status","Qty","Location","Approved"])head.append(cell("th",c,"background:#eef2f5"));table.append(head);
  for(const {m,b,d} of rows.slice(p*per,(p+1)*per)){
   const tr=document.createElement("tr");const urgent=d!==null&&d<=alerts.urgent,near=needsAttention(b.expiry,alerts);
   const tone=urgent?"background:#fde2e2;font-weight:600":near?"background:#fff4d6":"";
   tr.append(cell("td",(m.brand||m.name)+(m.name_ar?" · "+m.name_ar:"")),cell("td",m.strength),cell("td",m.barcode,"font-family:monospace"),cell("td",b.lot),cell("td",b.expiry),cell("td",d===null?"—":String(d)),cell("td",expiryStatus(b.expiry,alerts),tone),cell("td",String(b.quantity)),cell("td",b.location),cell("td",m.approved?"Yes":"Draft"));
   table.append(tr);
  }
  if(!rows.length){const tr=document.createElement("tr");const td=cell("td","No batches registered / لا توجد تشغيلات مسجلة") as HTMLTableCellElement;td.colSpan=10;tr.append(td);table.append(tr)}
  page.append(table);
  const foot=document.createElement("div");foot.setAttribute("style","position:absolute;bottom:20px;left:32px;right:32px;font-size:11px;color:#555");foot.textContent="Reference only — verify lot and expiry on the physical package and follow approved pharmacy policy. / مرجع فقط — تحققي من التشغيلة والصلاحية على العبوة.";page.append(foot);
  holder.append(page);document.body.append(holder);
  try{const png=await toPng(page,{pixelRatio:2,backgroundColor:"#ffffff",cacheBust:false,width:1123,height:794});if(p)pdf.addPage();pdf.addImage(png,"PNG",0,0,297,210)}finally{holder.remove()}
 }
 pdf.save(`medication-expiry-${new Date().toISOString().slice(0,10)}.pdf`);
}

export function MedicationAdmin(){
 const [items,setItems]=useState<Draft[]>([]),[alerts,setAlerts]=useState<AlertDays>(DEFAULT_ALERTS),[alertForm,setAlertForm]=useState<AlertDays>(DEFAULT_ALERTS);
 const [draft,setDraft]=useState<Draft>(blank),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[ocrNotes,setOcrNotes]=useState("");
 const [history,setHistory]=useState<Audit[]|null>(null);
 async function load(){try{const r=await fetch("/api/admin/medication",{cache:"no-store"});if(!r.ok)throw Error();const j=await r.json() as {items:Draft[];alerts:AlertDays};setItems(j.items);setAlerts(j.alerts);setAlertForm(j.alerts)}catch{setMessage("Database unavailable / قاعدة البيانات غير متاحة")}}
 async function loadHistory(){try{const r=await fetch("/api/admin/medication?audit=1",{cache:"no-store"});const j=await r.json();if(!r.ok)throw Error(j.error);setHistory(j)}catch(e){setMessage(e instanceof Error&&e.message?e.message:"History unavailable")}}
 useEffect(()=>{if(demo)return;fetch("/api/admin/medication",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const j=await r.json() as {items:Draft[];alerts:AlertDays};setItems(j.items);setAlerts(j.alerts);setAlertForm(j.alerts)}).catch(()=>setMessage("Database unavailable / قاعدة البيانات غير متاحة"))},[]);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);try{const r=await fetch("/api/admin/medication",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(draft)});const j=await r.json();if(!r.ok)throw Error(j.error);setDraft({...j,package_photo:undefined});setMessage(j.audit===false?"Saved, but the audit entry was not written / تم الحفظ دون تسجيل في السجل":"Saved / تم الحفظ");await load();if(history)await loadHistory()}catch(e){setMessage(e instanceof Error?e.message:"Failed")}finally{setBusy(false)}}
 async function remove(){if(!draft.id||!window.confirm("Delete medication and its batches? / حذف الدواء وتشغيلاته؟"))return;setBusy(true);try{const r=await fetch("/api/admin/medication?id="+encodeURIComponent(draft.id),{method:"DELETE"});if(!r.ok)throw Error();setDraft(blank());setMessage("Deleted / تم الحذف");await load();if(history)await loadHistory()}catch{setMessage("Delete failed")}finally{setBusy(false)}}
 async function saveAlerts(e:React.FormEvent){e.preventDefault();setBusy(true);try{const r=await fetch("/api/admin/settings",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({medcheck_alerts:alertForm})});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error);setMessage("Alert settings saved / تم حفظ إعدادات التنبيه");await load()}catch(e){setMessage(e instanceof Error&&e.message?e.message:"Failed")}finally{setBusy(false)}}
 async function exportXlsx(){const {Workbook}=await import("exceljs");const wb=new Workbook();const ws=wb.addWorksheet("Medication");ws.addRow(["Name","Strength","Barcode","Lot","Expiry","Days left","Quantity","Location","Status","Approved"]);for(const m of items)for(const b of m.batches)ws.addRow([m.name,m.strength,m.barcode,b.lot,b.expiry,daysLeft(b.expiry),b.quantity,b.location,expiryStatus(b.expiry,alerts),m.approved]);const data=await wb.xlsx.writeBuffer();const blob=new Blob([new Uint8Array(data)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="medication-stock.xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 if(demo)return <main className="glass p-4"><h1 className="text-xl font-bold">Medication Admin / إدارة الأدوية</h1><p>Read-only test preview. Database registration and edits are disabled. / نسخة اختبار للعرض فقط، التسجيل والتعديل معطلان.</p></main>;
 const attention=items.reduce((n,m)=>n+m.batches.filter(b=>needsAttention(b.expiry,alerts)).length,0);
 const photoSrc=draft.package_photo?draft.package_photo:draft.package_photo===undefined&&draft.has_photo&&draft.id?`/api/admin/medication?photo=${draft.id}&v=${encodeURIComponent(draft.updated_at)}`:"";
 return <main className="space-y-4"><h1 className="text-2xl font-bold">Medication Admin / إدارة الأدوية</h1>
 <p>Registered / المسجلة: {items.length} · Units / العبوات: {items.reduce((n,m)=>n+m.batches.reduce((s,b)=>s+b.quantity,0),0)} · Batches needing attention / تشغيلات تحتاج متابعة: {attention}</p><p role="status">{message}</p>
 <div className="glass p-4 space-y-3"><div className="flex flex-wrap gap-2"><button className="btn btn-primary" onClick={()=>setDraft(blank())}>New medication / دواء جديد</button><button className="btn btn-ghost" onClick={()=>void exportXlsx().catch(()=>setMessage("Export failed"))}>Excel</button><button className="btn btn-ghost" onClick={()=>void exportPdf(items,alerts).catch(()=>setMessage("PDF export failed"))}>PDF expiry report / تقرير PDF</button></div><div className="grid gap-2">{items.map(m=><button key={m.id} className="btn btn-ghost justify-start" onClick={()=>setDraft({...structuredClone(m),package_photo:undefined})}>{m.name} · {m.strength} · {m.approved?"Approved":"Draft"}{m.has_photo?" · 📷":""}</button>)}</div></div>
 <form onSubmit={saveAlerts} className="glass p-4 space-y-2"><h2 className="font-semibold">Expiry alerts / تنبيهات الصلاحية (days before expiry · أيام قبل الانتهاء)</h2><div className="grid grid-cols-3 gap-2">{(["urgent","near","monitor"] as const).map((k,i)=><label key={k} className="block"><span className="label">{["Urgent / عاجل","Near expiry / قريب الانتهاء","Monitor / متابعة"][i]}</span><input className="field" type="number" min={1} max={730} value={alertForm[k]} onChange={e=>setAlertForm(a=>({...a,[k]:Number(e.target.value)}))}/></label>)}</div><p className="text-xs">Urgent &lt; near &lt; monitor. Staff see these levels; the Expiry alerts list shows batches up to the near-expiry limit.</p><button className="btn btn-ghost" disabled={busy}>Save alerts / حفظ</button></form>
 <MedcheckOcr onPhoto={p=>setDraft(d=>({...d,package_photo:p,approved:false}))} onText={setOcrNotes}/>{ocrNotes&&<div className="glass p-4"><p>Unverified label text / نص العبوة للمراجعة فقط</p><textarea className="field" rows={6} value={ocrNotes} onChange={e=>setOcrNotes(e.target.value)}/><p>انقلي القيم الصحيحة يدويًا بعد مراجعتها.</p></div>}
 <form onSubmit={save} className="glass p-4 space-y-3"><h2 className="font-semibold">{draft.id?"Edit / تعديل":"New / جديد"}: {draft.name||"—"}</h2>
 {photoSrc&&<div className="space-y-2"><Image unoptimized src={photoSrc} alt="Package photo / صورة العبوة" width={320} height={240} className="h-auto max-h-64 w-auto rounded-lg border border-white/10"/><p className="text-xs">Private: never shown to staff. / خاصة: لا تظهر للموظفين.</p><button type="button" className="btn btn-ghost" onClick={()=>setDraft(d=>({...d,package_photo:"",approved:false}))}>Remove photo / حذف الصورة</button></div>}
 {draft.package_photo===""&&draft.has_photo&&<p className="text-warn">Photo will be removed when you save. / ستُحذف الصورة عند الحفظ.</p>}
 <MedcheckScanner onScan={raw=>{const s=parseScan(raw);setDraft(d=>({...d,barcode:s.barcode,approved:false,batches:s.expiry&&s.lot&&!d.batches.some(b=>b.lot===s.lot&&b.expiry===s.expiry)?[...d.batches,{lot:s.lot,expiry:s.expiry,quantity:0,location:""}]:d.batches}))}}/>
 {fields.map(([key,label])=><label key={key} className="block"><span className="label">{label}</span><textarea rows={key==="name"||key==="barcode"?1:2} className="field" value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value,approved:false}))}/></label>)}
 {(["high_alert","lasa","approved"] as const).map((key,i)=><label key={key} className="flex gap-2"><input type="checkbox" checked={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.checked,...(key!=="approved"?{approved:false}:{})}))}/>{["High-Alert","LASA","Approved against reference / تمت المراجعة وفق المرجع"][i]}</label>)}
 <h2 className="font-semibold">Batches & stock / التشغيلات والمخزون</h2>{draft.batches.map((b,i)=><div key={i} className="rounded-xl border border-white/10 p-3 grid gap-2">{(["lot","expiry","quantity","location"] as const).map(k=><label key={k} className="block">{({lot:"Lot / التشغيلة",expiry:"Expiry / الصلاحية",quantity:"Quantity / الكمية",location:"Location / الموقع"})[k]}<input className="field" type={k==="expiry"?"date":k==="quantity"?"number":"text"} min={k==="quantity"?0:undefined} value={b[k]} onChange={e=>setDraft(d=>({...d,batches:d.batches.map((x,j)=>i===j?{...x,[k]:k==="quantity"?Number(e.target.value):e.target.value}:x)}))}/></label>)}{b.expiry&&<p className="text-sm">{expiryStatus(b.expiry,alerts)}</p>}<button type="button" className="btn btn-ghost" onClick={()=>setDraft(d=>({...d,batches:d.batches.filter((_,j)=>i!==j)}))}>Remove batch / حذف التشغيلة</button></div>)}
 <button type="button" className="btn btn-ghost" onClick={()=>setDraft(d=>({...d,batches:[...d.batches,{lot:"",expiry:"",quantity:0,location:""}]}))}>Add batch / إضافة تشغيلة</button><div className="flex gap-2"><button className="btn btn-primary" disabled={busy}>Save / حفظ</button><button type="button" className="btn btn-ghost" disabled={busy||!draft.id} onClick={remove}>Delete / حذف</button></div></form>
 <section className="glass p-4 space-y-2"><div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Audit history / سجل التعديلات</h2><button className="btn btn-ghost" onClick={()=>void loadHistory()}>{history?"Refresh / تحديث":"Show / عرض"}</button></div>
 {history&&!history.length&&<p>No entries yet / لا توجد سجلات</p>}
 {history&&history.map(h=><details key={h.id} className="rounded-lg bg-white/5 p-2"><summary><bdi>{new Date(h.at).toLocaleString("en-GB",{timeZone:"Asia/Riyadh"})}</bdi> · {({create:"Created / إضافة",update:"Updated / تعديل",delete:"Deleted / حذف"} as Record<string,string>)[h.action]??h.action} · <bdi>{h.medication_name}</bdi> · {h.actor}</summary><pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(h.changes,null,1)}</pre></details>)}
 </section></main>
}
