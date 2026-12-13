export type Batch = { lot: string; expiry: string; quantity: number; location: string };
export type Medication = {
 id: string; name: string; name_ar: string; brand: string; strength: string; barcode: string;
 indications: string; route: string; preparation: string; storage: string; after_opening: string;
 precautions: string; reference: string; high_alert: boolean; lasa: boolean; approved: boolean;
 updated_at: string; package_photo?: string; batches: Batch[];
};
export type PublicMedication = Omit<Medication,"batches"|"package_photo"> & { batches: Omit<Batch,"quantity"|"location">[] };
export const enabled = process.env.NEXT_PUBLIC_MEDCHECK_ENABLED === "true";
export const demo = process.env.NEXT_PUBLIC_MEDCHECK_DEMO === "true";
export function normalizeBarcode(s:string) { return /^\d{8,14}$/.test(s) ? s.padStart(14,"0") : s; }
export function isGtin14(s:string){return /^\d{14}$/.test(s) && [...s.slice(0,13)].reduce((sum,x,i)=>sum+Number(x)*(i%2===0?3:1),0)%10 === (10-Number(s[13]))%10; }
export function daysLeft(expiry: string, now = new Date()): number | null {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return null;
 const date = new Date(expiry+"T00:00:00Z");
 if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==expiry) return null;
 const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Riyadh",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const p = (k:string)=>today.find(x=>x.type===k)?.value ?? "";
 return Math.round((date.getTime()-Date.parse(p("year")+"-"+p("month")+"-"+p("day")+"T00:00:00Z"))/86400000);
}
export function expiryStatus(expiry: string) {
 const d=daysLeft(expiry);
 return d===null?"Unknown / غير معروف":d<0?"Expired / منتهي":d===0?"Expires today / ينتهي اليوم":d<=7?"Urgent / عاجل":d<=30?"Near expiry / قريب الانتهاء":d<=90?"Monitor / متابعة":"Valid / ساري";
}
export function publicMedication(m: Medication): PublicMedication {
 return {id:m.id,name:m.name,name_ar:m.name_ar,brand:m.brand,strength:m.strength,barcode:m.barcode,indications:m.indications,route:m.route,preparation:m.preparation,storage:m.storage,after_opening:m.after_opening,precautions:m.precautions,reference:m.reference,high_alert:m.high_alert,lasa:m.lasa,approved:m.approved,updated_at:m.updated_at,batches:m.batches.map(b=>({lot:b.lot,expiry:b.expiry}))};
}
// Recognize only supported, unambiguous GS1 elements. Never infer missing expiry or lot.
export function parseScan(input:string): {barcode:string;lot?:string;expiry?:string} {
 const raw=input.trim().replace(/^\]d2/,"");
 const parent=raw.match(/^\(01\)(\d{14})(?=\(|$)/);
 const gs=raw.match(/^01(\d{14})/);
 if(!parent&&!gs) return {barcode:raw};
 const barcode=(parent??gs)![1];
 if(!isGtin14(barcode)) return {barcode:raw};
 const result:{barcode:string;lot?:string;expiry?:string}={barcode};
 let exp:string|undefined, lot:string|undefined;
 if(parent){
  const elements=[...raw.matchAll(/\((\d{2,4})\)([^()]*)/g)];
  if(elements.map(x=>x[0]).join("")!==raw || elements.filter(x=>x[1]==="17").length>1 || elements.filter(x=>x[1]==="10").length>1)return result;
  exp=elements.find(x=>x[1]==="17")?.[2];lot=elements.find(x=>x[1]==="10")?.[2];
 }else{
  let rest=raw.slice(16);
  while(rest){
   if(rest.startsWith("\x1d")){rest=rest.slice(1);continue;}
   const ai=rest.slice(0,2);rest=rest.slice(2);
   if(ai==="17"||ai==="11"||ai==="15"){
    const val=rest.slice(0,6);if(!/^\d{6}$/.test(val))return result;rest=rest.slice(6);
    if(ai==="17"){if(exp!==undefined)return result;exp=val}
   }else if(ai==="10"||ai==="21"){
    const end=rest.indexOf("\x1d");const val=end<0?rest:rest.slice(0,end);
    if(!val||val.length>20)return result;
    if(ai==="10"){if(lot!==undefined)return result;lot=val}
    rest=end<0?"":rest.slice(end+1);
   }else return result;
  }
 }
 if(exp&&/^\d{6}$/.test(exp)){
  const y=2000+Number(exp.slice(0,2)),m=Number(exp.slice(2,4)),d=Number(exp.slice(4,6));
  if(m>=1&&m<=12&&d>=1){const v=y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");if(daysLeft(v)!==null)result.expiry=v;}
 }
 if(lot&&lot.length<=20)result.lot=lot;
 return result;
}
