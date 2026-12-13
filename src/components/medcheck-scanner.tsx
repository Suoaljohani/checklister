"use client";
import {useEffect,useId,useRef,useState} from "react";
import type {Html5Qrcode} from "html5-qrcode";
import Image from "next/image";
type Attempt = "reading" | "failed" | "cancelled";

export function MedcheckScanner({onScan,onAttempt,testImage=false}:{onScan:(value:string)=>void;onAttempt?:(state:Attempt)=>void;testImage?:boolean}){
 const id="medscan-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const reader=useRef<Html5Qrcode|null>(null);
 const mounted=useRef(true),locked=useRef(false),accepted=useRef(false);
 const [state,setState]=useState<"idle"|"starting"|"live"|"photo"|"stopping">("idle");
 const [error,setError]=useState(""),[result,setResult]=useState(""),[photoUrl,setPhotoUrl]=useState(""),[photoName,setPhotoName]=useState("");
 const photoRef=useRef("");
 function resetPhoto(){if(photoRef.current)URL.revokeObjectURL(photoRef.current);photoRef.current="";setPhotoUrl("");setPhotoName("");}
 const callback=useRef(onScan);useEffect(()=>{callback.current=onScan},[onScan]);
 async function release(){
  const r=reader.current;if(!r)return;
  try{if(r.isScanning)await r.stop()}catch{/* stop tracks below */}
  try{r.clear()}catch{/* view may have unmounted */}
  const element=document.getElementById(id);
  element?.querySelectorAll("video").forEach(v=>{const stream=v.srcObject as MediaStream|null;stream?.getTracks().forEach(t=>t.stop());v.srcObject=null});
  reader.current=null;
 }
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(photoRef.current)URL.revokeObjectURL(photoRef.current);void release()}},[]); // eslint-disable-line react-hooks/exhaustive-deps
 async function init(){
  const {Html5Qrcode,Html5QrcodeSupportedFormats:F}=await import("html5-qrcode");
  if(!mounted.current)throw Error("closed");
  const r=new Html5Qrcode(id,{verbose:false,formatsToSupport:[F.DATA_MATRIX,F.QR_CODE,F.EAN_13,F.EAN_8,F.CODE_128,F.UPC_A,F.UPC_E,F.ITF,F.CODE_39],experimentalFeatures:{useBarCodeDetectorIfSupported:false}});
  reader.current=r;return r;
 }
 async function finish(raw:string){
  if(accepted.current||!mounted.current)return;
  accepted.current=true;setState("stopping");
  await release();locked.current=false;
  if(!mounted.current)return;
  setResult(raw);setState("idle");callback.current(raw);
 }
 async function start(){
  if(locked.current)return;locked.current=true;accepted.current=false;setError("");setResult("");resetPhoto();setState("starting");onAttempt?.("reading");
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error("Camera API unavailable");
   const r=await init();
   await r.start({facingMode:"environment"},{fps:8},raw=>{if(!accepted.current)void finish(raw)},()=>{});
   if(!mounted.current){await release();return}
   if(!accepted.current)setState("live");
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.("failed");setError("تعذر فتح الكاميرا. اسمحي بإذن الكاميرا أو افتحي الرابط في Safari، أو استخدمي تصوير الباركود. / Camera unavailable. Allow camera access or open in Safari, or use photo scan.")}}
 }
 async function stop(){
  accepted.current=true;setState("stopping");await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.("cancelled");}
 }
 async function photo(file:File|undefined){
  if(!file||locked.current)return;locked.current=true;accepted.current=false;setError("");setResult("");resetPhoto();setState("photo");onAttempt?.("reading");
  try{
   if(file.size>20*1024*1024)throw Error("Photo too large");
   const objectUrl=URL.createObjectURL(file);photoRef.current=objectUrl;setPhotoUrl(objectUrl);setPhotoName(file.name||"Camera photo");
   const r=await init();let raw:string;
   try{raw=await r.scanFile(file,false)}catch{
    // Try a locally normalized image when the original is very large or not in a common format.
    const img=new window.Image();img.src=objectUrl;await img.decode();
    const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image unavailable");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image conversion failed")),"image/png"));
    await release();const retry=await init();raw=await retry.scanFile(new File([blob],"normalized.png",{type:"image/png"}),false);
   }
   await finish(raw);
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.("failed");setError("لم تتم قراءة الباركود من الصورة. صوري الرمز كاملًا بإضاءة جيدة أو اختاري صورة JPG/PNG واضحة. / No barcode read. Try a clear JPG or PNG.")}}
 }
 async function tryImage(){
  if(locked.current)return;
  try{const QR=await import("qrcode");const data=await QR.toDataURL("00000000000000",{width:400,margin:4});const blob=await (await fetch(data)).blob();await photo(new File([blob],"TEST-QR.png",{type:"image/png"}))}
  catch{if(mounted.current)setError("تعذر تجهيز صورة الاختبار / Could not prepare test image")}
 }
 return <div className="space-y-3">
  <button type="button" className="btn btn-primary w-full" disabled={state==="starting"||state==="photo"||state==="stopping"} onClick={()=>state==="live"?void stop():void start()}>{state==="live"?"Stop camera / إغلاق الكاميرا":state==="starting"?"Opening camera… / فتح الكاميرا":state==="photo"?"Reading image… / قراءة الصورة":state==="stopping"?"Closing… / إغلاق":"Scan Medication / مسح الباركود"}</button>
  <div id={id} className="w-full overflow-hidden rounded-xl [&_video]:w-full [&_video]:rounded-xl" aria-label="Barcode camera"/>
  {state==="live"&&<p className="text-sm text-ink-2">وجهي الكاميرا نحو الباركود كاملًا / Keep the whole barcode in focus.</p>}
  <div className="grid grid-cols-2 gap-2">
    <label className="btn btn-ghost cursor-pointer text-center" aria-disabled={state!=="idle"}>Take photo / تصوير<input type="file" accept="image/*" capture="environment" className="sr-only" disabled={state!=="idle"} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void photo(f)}}/></label>
    <label className="btn btn-ghost cursor-pointer text-center" aria-disabled={state!=="idle"}>Upload / رفع صورة<input type="file" accept="image/*" className="sr-only" disabled={state!=="idle"} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void photo(f)}}/></label>
  </div>
  {testImage&&<button type="button" className="btn btn-ghost w-full" disabled={state!=="idle"} onClick={()=>void tryImage()}>Test image decoding / اختبار قراءة صورة تلقائيًا</button>}
  {photoUrl&&<div className="rounded-xl border border-white/15 p-3 space-y-2"><p className="font-semibold" dir="rtl">الصورة المختارة (معاينة مؤقتة)</p><Image unoptimized src={photoUrl} width={240} height={180} alt="Selected barcode photo" className="mx-auto max-h-44 w-auto max-w-full object-contain rounded-lg"/><p className="text-xs break-all">{photoName}</p><p className="text-xs text-ink-2" dir="rtl">تُقرأ داخل جهازك فقط ولا تُرفع أو تُحفظ في قاعدة البيانات.</p></div>}
  {state==="photo"&&<p role="status" className="text-sky font-semibold">Reading barcode… / جاري تحليل الصورة وقراءة الباركود</p>}
  {result&&<div role="status" className="rounded-xl border border-emerald-400/60 p-3"><p className="font-semibold text-emerald-300">✓ Barcode read / تمت قراءة الباركود</p><p className="break-all"><bdi>{result}</bdi></p><p className="text-sm text-ink-2">See lookup result below / نتيجة البحث بالأسفل</p></div>}
  {error&&<div role="alert" className="rounded-xl border border-amber-400/60 p-3 text-warn"><p className="font-semibold">لم يكتمل المسح / Scan unsuccessful</p><p className="text-sm">{error}</p><p className="text-sm">لم تُسجّل أي بيانات دوائية / No medication data was saved.</p></div>}
 </div>
}
