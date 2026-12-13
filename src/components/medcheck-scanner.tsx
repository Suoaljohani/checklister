"use client";
import {useEffect,useId,useRef,useState} from "react";
import type {Html5Qrcode} from "html5-qrcode";
import Image from "next/image";
import {FULL,imageVariant,scanRegions,type Crop} from "@/lib/medcheck-image";
import {matrixTestFile} from "@/lib/medcheck-test-code";
type Attempt = "reading" | "failed" | "cancelled";

export function MedcheckScanner({onScan,onAttempt,testImage=false}:{onScan:(value:string)=>void;onAttempt?:(state:Attempt)=>void;testImage?:boolean}){
 const id="medscan-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
 const reader=useRef<Html5Qrcode|null>(null);
 const liveTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const liveEpoch=useRef(0);
 const mounted=useRef(true),locked=useRef(false),accepted=useRef(false);
 const [state,setState]=useState<"idle"|"starting"|"live"|"photo"|"stopping">("idle");
 const [error,setError]=useState(""),[result,setResult]=useState(""),[photoUrl,setPhotoUrl]=useState(""),[photoName,setPhotoName]=useState("");
 const photoRef=useRef("");
 const [zoom,setZoom]=useState(2),[cx,setCx]=useState(.5),[cy,setCy]=useState(.5),[imageBusy,setImageBusy]=useState(false);
 const [progress,setProgress]=useState("");
 const crop:Crop={x:Math.min(1-1/zoom,Math.max(0,cx-.5/zoom)),y:Math.min(1-1/zoom,Math.max(0,cy-.5/zoom)),w:1/zoom,h:1/zoom};
 function resetPhoto(){if(photoRef.current)URL.revokeObjectURL(photoRef.current);photoRef.current="";setPhotoUrl("");setPhotoName("");setProgress("");setZoom(2);setCx(.5);setCy(.5);}
 const callback=useRef(onScan);useEffect(()=>{callback.current=onScan},[onScan]);
 async function release(){
  if(liveTimer.current)clearTimeout(liveTimer.current);liveTimer.current=null;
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
  setProgress("");setResult(raw);setState("idle");callback.current(raw);
 }
 async function start(){
  if(locked.current)return;locked.current=true;accepted.current=false;setError("");setResult("");resetPhoto();setState("starting");onAttempt?.("reading");
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error("Camera API unavailable");
   const r=await init();
   const epoch=++liveEpoch.current;
   await r.start({facingMode:"environment"},{fps:12,aspectRatio:1.333333,videoConstraints:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}}},raw=>{if(!accepted.current&&epoch===liveEpoch.current)void finish(raw)},()=>{});
   if(!mounted.current){await release();return}
   if(!accepted.current){setState("live");liveTimer.current=setTimeout(()=>{if(!accepted.current&&mounted.current&&epoch===liveEpoch.current)void stop(true)},20000)}
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.("failed");setError("تعذر فتح الكاميرا. اسمحي بإذن الكاميرا أو افتحي الرابط في Safari، أو استخدمي تصوير الباركود. / Camera unavailable. Allow camera access or open in Safari, or use photo scan.")}}
 }
 async function stop(timeout=false){
  accepted.current=true;++liveEpoch.current;setState("stopping");await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.(timeout?"failed":"cancelled");setError(timeout?"لم يُقرأ رمز خلال المحاولة. صوري الرمز من قرب أو جربي التقاط إطار الكاميرا. / No code detected. Try a close-up photo.":"تم إيقاف الكاميرا دون قراءة رمز / Camera stopped without a decoded code.")}
 }
 async function captureFrame(){
  if(state!=="live"||accepted.current)return;
  const video=document.getElementById(id)?.querySelector("video");if(!video||!video.videoWidth){setError("لا توجد صورة كاميرا جاهزة / Camera frame not ready");return}
  const c=document.createElement("canvas");c.width=video.videoWidth;c.height=video.videoHeight;const ctx=c.getContext("2d");if(!ctx)return;ctx.drawImage(video,0,0);
  const b=await new Promise<Blob|null>(resolve=>c.toBlob(resolve,"image/png"));if(!b||accepted.current||!mounted.current)return;
  accepted.current=true;++liveEpoch.current;await release();locked.current=false;await photo(new File([b],"camera-frame.png",{type:"image/png"}));
 }
 async function photo(file:File|undefined){
  if(!file||locked.current)return;locked.current=true;accepted.current=false;setError("");setResult("");resetPhoto();setState("photo");onAttempt?.("reading");
  try{
   if(file.size>20*1024*1024)throw Error("Photo too large");
   const objectUrl=URL.createObjectURL(file);photoRef.current=objectUrl;setPhotoUrl(objectUrl);setPhotoName(file.name||"Camera photo");
   setProgress("Original image / الصورة الأصلية");
   let raw:string;
   try{raw=await decodeFile(file)}catch{
    const img=new window.Image();img.src=objectUrl;await img.decode();
    raw=await decodeVariants(img,[{c:FULL,e:false,r:0},...scanRegions().map(c=>({c,e:true,r:0})),{c:FULL,e:true,r:90}]);
   }
   await finish(raw);
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.("failed");setError("لم تتم قراءة الباركود من الصورة. صوري الرمز كاملًا بإضاءة جيدة أو اختاري صورة JPG/PNG واضحة. / No barcode read. Try a clear JPG or PNG.")}}
 }
 async function decodeFile(file:File){await release();const r=await init();return r.scanFile(file,false)}
 async function decodeVariants(img:HTMLImageElement,variants:{c:Crop;e:boolean;r:number}[]){
  for(let i=0;i<variants.length;i++){
   if(!mounted.current)throw Error("closed");
   const v=variants[i];setProgress("Enhancement "+(i+1)+"/"+variants.length+" / تحسين الصورة");
   try{return await decodeFile(await imageVariant(img,v.c,v.e,v.r))}catch{/* next variant */}
  }
  throw Error("No code read");
 }
 async function retryCrop(){
  if(locked.current||!photoRef.current)return;
  locked.current=true;accepted.current=false;setError("");setResult("");setState("photo");setImageBusy(true);onAttempt?.("reading");
  try{const img=new window.Image();img.src=photoRef.current;await img.decode();
   const raw=await decodeVariants(img,[{c:crop,e:false,r:0},{c:crop,e:true,r:0},{c:crop,e:true,r:90},{c:crop,e:true,r:180}]);
   await finish(raw);
  }catch{await release();locked.current=false;if(mounted.current){setState("idle");onAttempt?.("failed");setError("تعذر قراءة الجزء المحدد. حددي الرمز كاملًا مع هامش أبيض أو أعيدي التصوير بإضاءة جيدة. / Include the entire code and its border.")}}
  finally{if(mounted.current)setImageBusy(false)}
 }
 async function tryImage(matrix=false){
  if(locked.current)return;
  try{if(matrix){await photo(await matrixTestFile());return}const QR=await import("qrcode");const data=await QR.toDataURL("00000000000000",{width:400,margin:4});const blob=await (await fetch(data)).blob();await photo(new File([blob],"TEST-QR.png",{type:"image/png"}))}
  catch{if(mounted.current)setError("تعذر تجهيز صورة الاختبار / Could not prepare test image")}
 }
 return <div className="space-y-3">
  <button type="button" className="btn btn-primary w-full" disabled={state==="starting"||state==="photo"||state==="stopping"} onClick={()=>state==="live"?void stop():void start()}>{state==="live"?"Stop camera / إغلاق الكاميرا":state==="starting"?"Opening camera… / فتح الكاميرا":state==="photo"?"Reading image… / قراءة الصورة":state==="stopping"?"Closing… / إغلاق":"Scan Medication / مسح الباركود"}</button>
  <div id={id} className="w-full overflow-hidden rounded-xl [&_video]:w-full [&_video]:rounded-xl" aria-label="Barcode camera"/>
  {state==="live"&&<div className="space-y-2"><p role="status" className="text-sm text-sky">Scanning… / جاري البحث عن الباركود</p><p className="text-sm text-ink-2">قرّبي الرمز مع ترك هامش حوله وثبتي الكاميرا. إذا تعذر المسح المباشر التقطي إطارًا لتحليله.</p><button type="button" className="btn btn-ghost w-full" onClick={()=>void captureFrame()}>Capture frame &amp; decode / التقاط إطار وتحليله</button></div>}
  <div className="grid grid-cols-2 gap-2">
    <label className="btn btn-ghost cursor-pointer text-center" aria-disabled={state!=="idle"}>Take photo / تصوير<input type="file" accept="image/*" capture="environment" className="sr-only" disabled={state!=="idle"} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void photo(f)}}/></label>
    <label className="btn btn-ghost cursor-pointer text-center" aria-disabled={state!=="idle"}>Upload / رفع صورة<input type="file" accept="image/*" className="sr-only" disabled={state!=="idle"} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void photo(f)}}/></label>
  </div>
  {testImage&&<div className="space-y-2"><button type="button" className="btn btn-ghost w-full" disabled={state!=="idle"} onClick={()=>void tryImage()}>Test QR / اختبار QR</button><button type="button" className="btn btn-ghost w-full" disabled={state!=="idle"} onClick={()=>void tryImage(true)}>Test DataMatrix / اختبار الباركود الدوائي المربع</button><p className="text-xs">رموز اصطناعية للتأكد من عمل قارئ الصور، لا تمثل دواءً حقيقيًا.</p></div>}
  {photoUrl&&<div className="rounded-xl border border-white/15 p-3 space-y-2"><p className="font-semibold" dir="rtl">الصورة المختارة (معاينة مؤقتة)</p><div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg"><Image unoptimized src={photoUrl} width={360} height={360} alt="Selected barcode photo" className="block h-auto max-h-96 w-auto max-w-full object-contain"/><div aria-hidden="true" className="pointer-events-none absolute border-2 border-yellow-300" style={{left:(crop.x*100)+"%",top:(crop.y*100)+"%",width:(crop.w*100)+"%",height:(crop.h*100)+"%",boxShadow:"0 0 0 200px rgba(0,0,0,.28)"}}/></div><div className="space-y-2"><p className="text-sm" dir="rtl">حددي الباركود داخل الإطار الأصفر لإعادة القراءة.</p><label className="block text-xs">Zoom / التكبير<input className="block w-full" type="range" min="1" max="6" step=".5" value={zoom} disabled={state!=="idle"} onChange={e=>setZoom(Number(e.target.value))}/></label><label className="block text-xs">Horizontal / أفقي<input className="block w-full" type="range" min="0" max="1" step=".025" value={cx} disabled={state!=="idle"} onChange={e=>setCx(Number(e.target.value))}/></label><label className="block text-xs">Vertical / عمودي<input className="block w-full" type="range" min="0" max="1" step=".025" value={cy} disabled={state!=="idle"} onChange={e=>setCy(Number(e.target.value))}/></label><button type="button" className="btn btn-primary w-full" disabled={state!=="idle"||imageBusy} onClick={()=>void retryCrop()}>Enhance &amp; scan crop / تحسين وقراءة الجزء المحدد</button></div><p className="text-xs break-all">{photoName}</p><p className="text-xs text-ink-2" dir="rtl">تُقرأ داخل جهازك فقط ولا تُرفع أو تُحفظ في قاعدة البيانات.</p></div>}
  {state==="photo"&&<p role="status" className="text-sky font-semibold">Reading barcode… / جاري تحليل الصورة وقراءة الباركود {progress}</p>}
  {result&&<div role="status" className="rounded-xl border border-emerald-400/60 p-3"><p className="font-semibold text-emerald-300">✓ Barcode read / تمت قراءة الباركود</p><p className="break-all"><bdi>{result}</bdi></p><p className="text-sm text-ink-2">See lookup result below / نتيجة البحث بالأسفل</p></div>}
  {error&&<div role="alert" className="rounded-xl border border-amber-400/60 p-3 text-warn"><p className="font-semibold">لم يكتمل المسح / Scan unsuccessful</p><p className="text-sm">{error}</p><p className="text-sm">لم تُسجّل أي بيانات دوائية / No medication data was saved.</p></div>}
 </div>
}
