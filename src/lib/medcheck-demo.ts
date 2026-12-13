import type { Medication } from "./medcheck.ts";
export function demoMedication(now=new Date()):Medication{
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Riyadh",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const p=(k:string)=>today.find(x=>x.type===k)?.value??"";
 const base=Date.parse(p("year")+"-"+p("month")+"-"+p("day")+"T00:00:00Z");
 const date=(offset:number)=>new Date(base+offset*86400000).toISOString().slice(0,10);
 return {id:"demo-only",name:"DEMO product — not a medicine",name_ar:"عبوة اختبار وهمية — ليست دواء",brand:"TEST ONLY",strength:"N/A",barcode:"00000000000000",indications:"No clinical information / لا توجد تعليمات سريرية",route:"Not applicable / غير منطبق",preparation:"Not applicable / غير منطبق",storage:"Test only / للاختبار فقط",after_opening:"Reference field only / حقل مرجعي فقط",precautions:"Not for clinical use / غير صالح للاستخدام السريري",reference:"Synthetic test fixture / بيانات افتراضية",high_alert:false,lasa:false,approved:false,updated_at:now.toISOString(),batches:[{lot:"TEST-EXPIRED",expiry:date(-1),quantity:11,location:"TEST"},{lot:"TEST-URGENT",expiry:date(3),quantity:22,location:"TEST"},{lot:"TEST-VALID",expiry:date(120),quantity:33,location:"TEST"}]};
}
