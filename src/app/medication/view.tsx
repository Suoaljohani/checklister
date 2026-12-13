"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import Image from "next/image";
import {MedcheckOcr} from "@/components/medcheck-ocr";
import {MedcheckScanner} from "@/components/medcheck-scanner";
import {daysLeft,expiryStatus,expiryLevel,needsAttention,parseScan,normalizeBarcode,demo,DEFAULT_ALERTS,type AlertDays,type PublicMedication} from "@/lib/medcheck";
import {useStaff} from "@/components/staff";
function SampleCode(){
 const [url,setUrl]=useState("");
 const [open,setOpen]=useState(false);
 useEffect(()=>{if(open&&!url)void import("qrcode").then(m=>m.toDataURL("00000000000000",{width:256,margin:4})).then(setUrl).catch(()=>{})},[open,url]);
 return <div><button type="button" className="btn btn-ghost mt-2" onClick={()=>setOpen(x=>!x)}>{open?"Hide test QR / إخفاء رمز الاختبار":"Show test QR / إظهار رمز الاختبار"}</button>{open&&url&&<div className="mt-2"><Image unoptimized src={url} alt="Synthetic QR: 00000000000000" width={256} height={256}/><a className="btn btn-ghost mt-2" href={url} download="medcheck-test-qr.png">Save test QR / حفظ رمز الاختبار</a><p className="text-xs">اختبري من جهاز آخر أو احفظي الرمز ثم ارفعي الصورة. رمز افتراضي وليس باركود دواء.</p></div>}</div>
}
function StaffSignIn({onDone}:{onDone:()=>void}){
 const {mode,ready,signIn}=useStaff();
 const [no,setNo]=useState(""),[pw,setPw]=useState(""),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 if(!ready)return null;
 if(mode!=="accounts")return <p className="glass p-4 text-warn">Staff accounts are required for the medication library. Ask the head nurse. / مكتبة الأدوية تتطلب حساب موظف؛ راجعي رئيسة التمريض.</p>;
 return <form className="glass p-4 space-y-2" onSubmit={async e=>{e.preventDefault();setBusy(true);setMsg("");try{await signIn(no.trim(),pw);setPw("");onDone()}catch(x){setMsg(x instanceof Error?x.message:"Could not sign in")}finally{setBusy(false)}}}>
  <h2 className="font-semibold">Staff sign-in / دخول الموظف</h2>
  <input className="field" inputMode="numeric" autoComplete="username" placeholder="Employee number / الرقم الوظيفي" value={no} onChange={e=>setNo(e.target.value)}/>
  <input className="field" type="password" autoComplete="current-password" placeholder="Password / كلمة المرور" value={pw} onChange={e=>setPw(e.target.value)}/>
  <button className="btn btn-primary" disabled={busy||!no||!pw}>Sign in / دخول</button>{msg&&<p role="alert" className="text-danger">{msg}</p>}
 </form>;
}
export function MedicationView(){
 const [attempt,setAttempt]=useState<"idle"|"reading"|"failed"|"cancelled">("idle");
 const [items,setItems]=useState<PublicMedication[]>([]),[alerts,setAlerts]=useState<AlertDays>(DEFAULT_ALERTS),[needSignIn,setNeedSignIn]=useState(false),[reload,setReload]=useState(0),[error,setError]=useState(""),[loading,setLoading]=useState(true),[q,setQ]=useState(""),[scan,setScan]=useState<ReturnType<typeof parseScan>|null>(null),[mode,setMode]=useState<"all"|"alerts"|"risk">("all");
 useEffect(()=>{fetch("/api/medication",{cache:"no-store"}).then(async r=>{setNeedSignIn(r.status===401);if(!r.ok)throw Error(r.status===401?"Sign in as staff first / سجلي الدخول أولاً":"Medication library unavailable / المكتبة غير متاحة");const j=await r.json() as {items:PublicMedication[];alerts:AlertDays};setItems(j.items);setAlerts(j.alerts)}).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[reload]);
 function scanned(v:string){const s=parseScan(v);setScan(s);setQ(s.barcode);setMode("all");setAttempt("idle")}
 function scanAttempt(state:"reading"|"failed"|"cancelled"){setScan(null);setQ("");setAttempt(state)}
 useEffect(()=>{if(scan&&!loading&&!error)document.getElementById("medication-result")?.scrollIntoView({behavior:"smooth",block:"start"})},[scan,loading,error]);
 const shown=items.filter(m=>scan?normalizeBarcode(m.barcode)===normalizeBarcode(scan.barcode):[m.name,m.name_ar,m.brand,m.barcode,m.strength].some(x=>x.toLowerCase().includes(q.toLowerCase()))).filter(m=>mode==="alerts"?m.batches.some(b=>needsAttention(b.expiry,alerts)):mode==="risk"?m.high_alert||m.lasa:true);
 return <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-24 space-y-4">
 <Link href="/" className="btn btn-ghost">← Departments / الأقسام</Link><h1 className="text-3xl font-bold">Medication · الأدوية</h1>
 {demo&&<div role="alert" className="glass p-4 text-warn"><p className="font-bold">TEST ONLY · نسخة تجريبية غير سريرية</p><p>بيانات وهمية لا تمثل أدوية القسم، ولا تُستخدم لاتخاذ قرار علاجي.</p><button className="btn btn-ghost mt-2" onClick={()=>scanned("00000000000000")}>Try sample barcode / جرب باركود الاختبار</button><SampleCode/></div>}
 {demo&&<details className="glass p-3"><summary>Admin OCR test / اختبار قراءة النصوص للإدارة (تجريبي)</summary><MedcheckOcr/></details>}
 <section className="glass p-4 space-y-3"><MedcheckScanner onScan={scanned} onAttempt={scanAttempt} testImage={demo}/><form onSubmit={e=>{e.preventDefault();if(/^\d+$/.test(q.trim())||/^\(01\)/.test(q.trim()))scanned(q);else{setScan(null);setMode("all");setAttempt("idle")}}} className="flex gap-2"><input className="field flex-1 min-w-0" value={q} onChange={e=>{setQ(e.target.value);setScan(null);setAttempt("idle")}} placeholder="Search name or barcode / اسم أو باركود"/><button className="btn btn-ghost" type="submit">Check</button></form><div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{(["all","alerts","risk"] as const).map((m,i)=><button key={m} onClick={()=>{setMode(m);setScan(null);setQ("");setAttempt("idle")}} className="btn btn-ghost" aria-pressed={mode===m}>{["Library / المكتبة","Expiry alerts / الصلاحية","High-Alert & LASA"][i]}</button>)}</div></section>
 {error&&<p role="alert">{error}</p>}{needSignIn&&<StaffSignIn onDone={()=>{setLoading(true);setError("");setNeedSignIn(false);setReload(n=>n+1)}}/>}{loading&&<p>Loading…</p>}
 <section id="medication-result" className="space-y-4 scroll-mt-6" aria-live="polite">
 {attempt==="reading"&&<p className="glass p-4">Reading barcode / بانتظار نتيجة المسح</p>}
 {(attempt==="failed"||attempt==="cancelled")&&<p className="glass p-4 text-warn">No new result. Scan again or open the library. / لا توجد نتيجة مسح جديدة؛ أعيدي المحاولة أو افتحي المكتبة.</p>}
 {attempt==="idle"&&scan&&!loading&&!error&&<div className={"glass p-4 "+(shown.length?"":"text-warn")}><h2 className="font-semibold">{shown.length?"Product found / تم العثور على المنتج":"Product not registered / المنتج غير مسجل"}</h2><p className="break-all"><bdi>{scan.barcode}</bdi></p><p className="text-sm">Barcode identification only; verify physical lot and expiry. / تعريف المنتج فقط؛ تحققي من التشغيلة والصلاحية على العبوة.</p></div>}
 {attempt==="idle"&&!loading&&!error&&!shown.length&&<p className="glass p-4">{scan?"Medication not registered. Inform head nurse. / الدواء غير مسجل، يرجى إبلاغ رئيسة التمريض.":"No matching medications / لا توجد أدوية مطابقة"}</p>}
 {attempt==="idle"&&shown.map(m=><article key={m.id} className="glass p-4 space-y-3"><h2 className="text-xl font-semibold">{m.brand||m.name} · {m.strength}</h2><p>{m.name} {m.name_ar}</p>{(m.high_alert||m.lasa)&&<p className="text-danger">{m.high_alert?"HIGH-ALERT ":""}{m.lasa?"LASA":""}</p>}
 <h3 className="font-semibold">Batch expiry / صلاحية التشغيلات</h3>
 {scan&&!scan.lot&&!scan.expiry&&<p className="text-warn text-sm">Product barcode only: compare lot and expiry printed on the physical package. / طابق التشغيلة والصلاحية مع العبوة.</p>}
 {scan?.expiry&&<p>Scanned expiry / الصلاحية المقروءة: <bdi dir="ltr">{scan.expiry}</bdi> · {expiryStatus(scan.expiry,alerts)} — verify against package.</p>}
 {!m.batches.length&&<p>Expiry unknown / الصلاحية غير مسجلة</p>}
 {m.batches.filter(b=>!scan?.lot||b.lot===scan.lot).filter(b=>!scan?.expiry||b.expiry===scan.expiry).map((b,i)=><div key={i} className="rounded-lg bg-white/5 p-3"><p>LOT {b.lot} · EXP {b.expiry}</p><p className={{expired:"text-danger font-semibold",today:"text-danger font-semibold",urgent:"text-danger font-semibold",near:"text-warn font-semibold",monitor:"text-warn",valid:"text-ink",unknown:"text-warn"}[expiryLevel(b.expiry,alerts)]}><bdi>{expiryStatus(b.expiry,alerts)}</bdi></p><p className="text-sm text-ink-2" dir="rtl">{(daysLeft(b.expiry)??0)<0?"منتهي منذ "+Math.abs(daysLeft(b.expiry)??0)+" يوم": "متبقي "+daysLeft(b.expiry)+" يوم"} <span dir="ltr">({Math.abs(daysLeft(b.expiry)??0)} d)</span></p></div>)}
 {scan&&(scan.lot||scan.expiry)&&!m.batches.some(b=>(!scan.lot||b.lot===scan.lot)&&(!scan.expiry||b.expiry===scan.expiry))&&<p role="alert" className="text-danger">Batch not matched / التشغيلة غير مطابقة. Verify physical package.</p>}
 {([["Indications / دواعي الاستخدام",m.indications],["Route / طريقة الإعطاء",m.route],["Preparation / التحضير والتخفيف",m.preparation],["Storage / التخزين",m.storage],["After opening / الصلاحية بعد الفتح",m.after_opening],["Precautions / الاحتياطات",m.precautions],["Reference / المرجع",m.reference]]).map(([label,value])=><div key={label}><h3 className="text-sm font-semibold">{label}</h3><p className="whitespace-pre-wrap text-ink-2">{value||"Not recorded / غير مسجل"}</p></div>)}
 <p className="text-xs text-ink-3">Updated / آخر تحديث: {m.updated_at.slice(0,10)}. Reference only; follow approved hospital policy. / مرجع فقط.</p></article>)}
 </section>
 </main>
}
