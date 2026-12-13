"use client";
import {useEffect,useId,useRef,useState} from "react";
import type {Html5Qrcode} from "html5-qrcode";

export function MedcheckScanner({onScan}:{onScan:(value:string)=>void}){
 const id="medscan-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const reader=useRef<Html5Qrcode|null>(null);
 const mounted=useRef(true),locked=useRef(false),accepted=useRef(false);
 const [state,setState]=useState<"idle"|"starting"|"live"|"photo"|"stopping">("idle");
 const [error,setError]=useState(""),[result,setResult]=useState("");
 const callback=useRef(onScan);useEffect(()=>{callback.current=onScan},[onScan]);
 async function release(){
  const r=reader.current;if(!r)return;
  try{if(r.isScanning)await r.stop()}catch{/* stop tracks below */}
  try{r.clear()}catch{/* view may have unmounted */}
  const element=document.getElementById(id);
  element?.querySelectorAll("video").forEach(v=>{const stream=v.srcObject as MediaStream|null;stream?.getTracks().forEach(t=>t.stop());v.srcObject=null});
  reader.current=null;
 }
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;void release()}},[]); // eslint-disable-line react-hooks/exhaustive-deps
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
  if(locked.current)return;locked.current=true;accepted.current=false;setError("");setResult("");setState("starting");
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error("Camera API unavailable");
   const r=await init();
   await r.start({facingMode:"environment"},{fps:8},raw=>{if(!accepted.current)void finish(raw)},()=>{});
   if(!mounted.current){await release();return}
   if(!accepted.current)setState("live");
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");setError("تعذر فتح الكاميرا. اسمحي بإذن الكاميرا أو افتحي الرابط في Safari، أو استخدمي تصوير الباركود. / Camera unavailable. Allow camera access or open in Safari, or use photo scan.")}}
 }
 async function stop(){
  accepted.current=true;setState("stopping");await release();locked.current=false;if(mounted.current)setState("idle");
 }
 async function photo(file:File|undefined){
  if(!file||locked.current)return;locked.current=true;accepted.current=false;setError("");setResult("");setState("photo");
  try{
   if(file.size>20*1024*1024)throw Error("Photo too large");
   const r=await init();const raw=await r.scanFile(file,false);await finish(raw);
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");setError("لم تتم قراءة الباركود من الصورة. صوري الرمز كاملًا بإضاءة جيدة أو اختاري صورة JPG/PNG واضحة. / No barcode read. Try a clear JPG or PNG.")}}
 }
 return <div className="space-y-3">
  <button type="button" className="btn btn-primary w-full" disabled={state==="starting"||state==="photo"||state==="stopping"} onClick={()=>state==="live"?void stop():void start()}>{state==="live"?"Stop camera / إغلاق الكاميرا":state==="starting"?"Opening camera… / فتح الكاميرا":state==="photo"?"Reading image… / قراءة الصورة":state==="stopping"?"Closing… / إغلاق":"Scan Medication / مسح الباركود"}</button>
  <div id={id} className="w-full overflow-hidden rounded-xl [&_video]:w-full [&_video]:rounded-xl" aria-label="Barcode camera"/>
  {state==="live"&&<p className="text-sm text-ink-2">وجهي الكاميرا نحو الباركود كاملًا / Keep the whole barcode in focus.</p>}
  <div className="grid grid-cols-2 gap-2">
    <label className="btn btn-ghost cursor-pointer text-center" aria-disabled={state!=="idle"}>Take photo / تصوير<input type="file" accept="image/*" capture="environment" className="sr-only" disabled={state!=="idle"} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void photo(f)}}/></label>
    <label className="btn btn-ghost cursor-pointer text-center" aria-disabled={state!=="idle"}>Upload / رفع صورة<input type="file" accept="image/*" className="sr-only" disabled={state!=="idle"} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void photo(f)}}/></label>
  </div>
  {result&&<p role="status" className="break-all text-sm text-sky">Barcode read / تم قراءة الباركود: <bdi>{result}</bdi></p>}
  {error&&<p role="alert" className="text-warn text-sm">{error}</p>}
 </div>
}
