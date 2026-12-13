"use client";
import { useEffect,useRef,useState } from "react";
type Detector = {detect:(source:HTMLVideoElement)=>Promise<{rawValue:string}[]>};
type DetectorCtor = new (options?:{formats:string[]})=>Detector;
export function MedcheckScanner({onScan}:{onScan:(value:string)=>void}){
 const [active,setActive]=useState(false),[error,setError]=useState("");
 const video=useRef<HTMLVideoElement>(null);
 const callback=useRef(onScan);useEffect(()=>{callback.current=onScan},[onScan]);
 useEffect(()=>{
  if(!active)return;
  let stopped=false,stream:MediaStream|undefined,timer:ReturnType<typeof setTimeout>|undefined;
  const stop=()=>{stopped=true;if(timer)clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())};
  async function start(){
   try{
    const Ctor=(window as unknown as {BarcodeDetector?:DetectorCtor}).BarcodeDetector;
    if(!Ctor)throw Error("Camera barcode detection not supported on this browser. Enter the barcode manually. / استخدم الإدخال اليدوي.");
    const detector=new Ctor();
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
    if(stopped){stream.getTracks().forEach(t=>t.stop());return}
    if(!video.current)throw Error("Camera unavailable");
    video.current.srcObject=stream;await video.current.play();
    const tick=async()=>{if(stopped||!video.current)return;try{const hits=await detector.detect(video.current);if(stopped)return;if(hits[0]?.rawValue){callback.current(hits[0].rawValue);setActive(false);stop();return}}catch{/* retry */}if(!stopped)timer=setTimeout(tick,250)};
    void tick();
   }catch(e){if(!stopped){setError(e instanceof Error?e.message:"Camera unavailable");setActive(false)}stop()}
  }
  void start();return stop;
 },[active]);
 return <div className="space-y-2"><button type="button" className="btn btn-primary w-full" onClick={()=>{setError("");setActive(v=>!v)}}>{active?"Stop camera / إغلاق الكاميرا":"Scan Medication / مسح الباركود"}</button>{active&&<video ref={video} autoPlay muted playsInline className="w-full rounded-xl"/>}{error&&<p role="alert" className="text-warn text-sm">{error}</p>}</div>
}
