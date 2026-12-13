"use client";
import {useRef,useState} from "react";
import Image from "next/image";
export function MedcheckOcr({onPhoto,onText}:{onPhoto?:(value:string)=>void;onText?:(value:string)=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[text,setText]=useState(""),[photo,setPhoto]=useState("");
 const file=useRef<File|null>(null);
 async function select(f:File|undefined){
  if(!f||busy)return;
  setText("");setMessage("");setPhoto("");file.current=null;setBusy(true);
  try{
   if(f.size>20*1024*1024)throw Error("File too large");
   const u=URL.createObjectURL(f);
   try{const img=new window.Image();img.src=u;await img.decode();const c=document.createElement("canvas");const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas unavailable");ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);const jpeg=c.toDataURL("image/jpeg",.75);if(jpeg.length>500000)throw Error("Photo too large after compression");setPhoto(jpeg);file.current=f;}finally{URL.revokeObjectURL(u)}
   setMessage("Photo ready / الصورة جاهزة");
  }catch{setMessage("تعذر تجهيز الصورة؛ اختاري صورة واضحة بصيغة JPG/PNG. / Unable to prepare photo.")}finally{setBusy(false)}
 }
 async function read(){
  if(!file.current||busy)return;setBusy(true);setText("");setMessage("Preparing OCR / تجهيز قارئ النصوص");
  let worker:Awaited<ReturnType<typeof import("tesseract.js").createWorker>>|undefined;
  try{
   const {createWorker}=await import("tesseract.js");
   worker=await createWorker("eng+ara",1,{workerPath:"/medcheck-ocr/worker.min.js",corePath:"/medcheck-ocr/core",logger:m=>{if(m.status==="recognizing text")setMessage("Reading text / قراءة النص "+Math.round(m.progress*100)+"%")}});
   const r=await worker.recognize(file.current);
   setText(r.data.text.trim());setMessage(r.data.text.trim()?"Review extracted text / راجعي النص المستخرج":"No text recognized / لم تتم قراءة النص");
  }catch{setMessage("OCR unavailable or image unreadable. Retry or enter manually. / تعذرت قراءة النص، أعيدي المحاولة أو أدخليه يدويًا.")}
  finally{try{await worker?.terminate()}catch{/* closed */}setBusy(false)}
 }
 return <section className="glass p-4 space-y-3"><h2 className="font-semibold">Package photo & OCR / تصوير العبوة وقراءة النصوص</h2><p className="text-sm text-ink-2" dir="rtl">قراءة النص مساعدة للتسجيل فقط. لا تعتمدين الاسم أو التركيز أو الصلاحية دون مطابقتها مع العبوة. قد يحتاج تحميل محرك اللغة أول مرة إلى الإنترنت؛ معالجة الصورة محلية.</p>
 <div className="grid grid-cols-2 gap-2"><label className="btn btn-ghost">Take photo / تصوير<input className="sr-only" type="file" accept="image/*" capture="environment" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void select(f)}}/></label><label className="btn btn-ghost">Choose image / اختيار<input className="sr-only" type="file" accept="image/*" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";void select(f)}}/></label></div>
 {photo&&<Image unoptimized src={photo} width={240} height={240} alt="Medication package preview" className="mx-auto max-h-64 h-auto w-auto rounded-lg object-contain"/>}
 <button type="button" className="btn btn-primary w-full" disabled={busy||!photo} onClick={()=>void read()}>Read label text / قراءة نص العبوة</button><p role="status">{message}</p>
 {text&&<><label className="block">Unverified OCR / نص غير معتمد<textarea className="field" rows={6} value={text} onChange={e=>setText(e.target.value)}/></label>{onText&&<button type="button" className="btn btn-ghost" onClick={()=>onText(text)}>Use as draft notes / نقل النص للمراجعة</button>}</>}
 {onPhoto&&photo&&<button type="button" className="btn btn-ghost" disabled={busy} onClick={()=>{onPhoto(photo);setMessage("Photo attached to draft / أُرفقت الصورة بالمسودة، احفظي بعد المراجعة")}}>Attach to draft / إرفاق بالمسودة</button>}
 </section>
}
