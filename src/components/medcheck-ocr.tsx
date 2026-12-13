"use client";
import {useRef,useState} from "react";
import Image from "next/image";
import {imageVariant,type Crop} from "@/lib/medcheck-image";
export function MedcheckOcr({onPhoto,onText}:{onPhoto?:(value:string)=>void;onText?:(value:string)=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[text,setText]=useState(""),[photo,setPhoto]=useState("");
 const file=useRef<File|null>(null);
 const [lang,setLang]=useState<"eng"|"ara"|"eng+ara">("eng"),[zoom,setZoom]=useState(1),[cx,setCx]=useState(.5),[cy,setCy]=useState(.5),[confidence,setConfidence]=useState<number|null>(null);
 const crop:Crop={x:Math.min(1-1/zoom,Math.max(0,cx-.5/zoom)),y:Math.min(1-1/zoom,Math.max(0,cy-.5/zoom)),w:1/zoom,h:1/zoom};
 async function select(f:File|undefined){
  if(!f||busy)return;
  setText("");setConfidence(null);setZoom(1);setCx(.5);setCy(.5);setMessage("");setPhoto("");file.current=null;setBusy(true);
  try{
   if(f.size>20*1024*1024)throw Error("File too large");
   const u=URL.createObjectURL(f);
   try{const img=new window.Image();img.src=u;await img.decode();const c=document.createElement("canvas");const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas unavailable");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);const jpeg=c.toDataURL("image/jpeg",.75);if(jpeg.length>500000)throw Error("Photo too large after compression");setPhoto(jpeg);file.current=f;}finally{URL.revokeObjectURL(u)}
   setMessage("Photo ready / الصورة جاهزة");
  }catch{setMessage("تعذر تجهيز الصورة؛ اختاري صورة واضحة بصيغة JPG/PNG. / Unable to prepare photo.")}finally{setBusy(false)}
 }
 async function read(){
  if(!file.current||busy)return;setBusy(true);setText("");setConfidence(null);setMessage("Preparing OCR / تجهيز قارئ النصوص");
  let worker:Awaited<ReturnType<typeof import("tesseract.js").createWorker>>|undefined;
  try{
   const {createWorker}=await import("tesseract.js");
   worker=await createWorker(lang,1,{workerPath:"/medcheck-ocr/worker.min.js",corePath:"/medcheck-ocr/core",logger:m=>{if(m.status==="recognizing text")setMessage("Reading text / قراءة النص "+Math.round(m.progress*100)+"%")}});
   await worker.setParameters({tessedit_pageseg_mode:"6" as import("tesseract.js").PSM});
   const u=URL.createObjectURL(file.current);let input:File;
   try{const img=new window.Image();img.src=u;await img.decode();input=await imageVariant(img,crop,true)}finally{URL.revokeObjectURL(u)}
   const r=await worker.recognize(input);
   setText(r.data.text.trim());setConfidence(r.data.confidence);setMessage(r.data.text.trim()?"Review extracted text / راجعي النص المستخرج":"No text recognized / لم تتم قراءة النص");
  }catch{setMessage("OCR unavailable or image unreadable. Retry or enter manually. / تعذرت قراءة النص، أعيدي المحاولة أو أدخليه يدويًا.")}
  finally{try{await worker?.terminate()}catch{/* closed */}setBusy(false)}
 }
 return <section className="glass p-4 space-y-3"><h2 className="font-semibold">Package photo & OCR / تصوير العبوة وقراءة النصوص</h2><p className="text-sm text-ink-2" dir="rtl">قراءة النص مساعدة للتسجيل فقط. لا تعتمدين الاسم أو التركيز أو الصلاحية دون مطابقتها مع العبوة. قد يحتاج تحميل محرك اللغة أول مرة إلى الإنترنت؛ معالجة الصورة محلية.</p>
 <div className="grid grid-cols-2 gap-2"><label className="btn btn-ghost">Take photo / تصوير<input className="sr-only" type="file" accept="image/*" capture="environment" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void select(f)}}/></label><label className="btn btn-ghost">Choose image / اختيار<input className="sr-only" type="file" accept="image/*" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void select(f)}}/></label></div>
 {photo&&<div className="space-y-2"><div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-lg"><Image unoptimized src={photo} width={320} height={320} alt="Medication package preview" className="block max-h-96 h-auto w-auto max-w-full object-contain"/><div aria-hidden="true" className="pointer-events-none absolute border-2 border-yellow-300" style={{left:crop.x*100+"%",top:crop.y*100+"%",width:crop.w*100+"%",height:crop.h*100+"%"}}/></div><p className="text-sm" dir="rtl">حددي النص المطبوع فقط، خصوصًا منطقة GTIN و LOT و EXP، بدل العبوة كاملة.</p><label className="block text-xs">Zoom / التكبير<input type="range" className="block w-full" min="1" max="6" step=".5" disabled={busy} value={zoom} onChange={e=>setZoom(Number(e.target.value))}/></label><label className="block text-xs">Horizontal / أفقي<input type="range" className="block w-full" min="0" max="1" step=".025" disabled={busy} value={cx} onChange={e=>setCx(Number(e.target.value))}/></label><label className="block text-xs">Vertical / عمودي<input type="range" className="block w-full" min="0" max="1" step=".025" disabled={busy} value={cy} onChange={e=>setCy(Number(e.target.value))}/></label></div>}
 <label className="block">Label language / لغة النص المطبوع<select className="field" value={lang} disabled={busy} onChange={e=>setLang(e.target.value as typeof lang)}><option value="eng">English / الأرقام والإنجليزية</option><option value="ara">Arabic / العربية</option><option value="eng+ara">Mixed / مختلط</option></select></label>
 <button type="button" className="btn btn-primary w-full" disabled={busy||!photo} onClick={()=>void read()}>Read label text / قراءة نص العبوة</button><p role="status">{message}</p>
 {confidence!==null&&<p role="status" className="text-warn text-sm">OCR confidence (estimated, not validation) / تقدير ثقة القراءة: {Math.round(confidence)}%. لا يعتمد أي حقل دون مراجعة بشرية.</p>}
 {text&&<><label className="block">Unverified OCR / نص غير معتمد<textarea className="field" rows={6} value={text} onChange={e=>setText(e.target.value)}/></label>{onText&&<button type="button" className="btn btn-ghost" onClick={()=>onText(text)}>Use as draft notes / نقل النص للمراجعة</button>}</>}
 {onPhoto&&photo&&<button type="button" className="btn btn-ghost" disabled={busy} onClick={()=>{onPhoto(photo);setMessage("Photo attached to draft / أُرفقت الصورة بالمسودة، احفظي بعد المراجعة")}}>Attach to draft / إرفاق بالمسودة</button>}
 </section>
}
