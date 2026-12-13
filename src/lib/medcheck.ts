export type Batch = { lot: string; expiry: string; quantity: number; location: string };
export type Medication = {
 id: string; name: string; name_ar: string; brand: string; strength: string; barcode: string;
 indications: string; route: string; preparation: string; storage: string; after_opening: string;
 precautions: string; reference: string; high_alert: boolean; lasa: boolean; approved: boolean;
 updated_at: string; batches: Batch[];
};
export type PublicMedication = Omit<Medication,"batches"> & { batches: Omit<Batch,"quantity"|"location">[] };
export const enabled = process.env.NEXT_PUBLIC_MEDCHECK_ENABLED === "true";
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
// EAN/GTIN check digit, and GS1 DataMatrix element strings (01, 17, 10, 21).
export function parseScan(input:string): {barcode:string;lot?:string;expiry?:string} {
 const raw=input.trim().replace(/^\]d2/,"");
 const parent=raw.match(/^\(01\)(\d{14})/);
 const gs=raw.match(/^01(\d{14})/);
 if(!parent&&!gs) return {barcode:raw};
 const barcode=(parent??gs)![1];
 const result:{barcode:string;lot?:string;expiry?:string}={barcode};
 const expiry=parent?raw.match(/\(17\)(\d{6})/)?.[1]:raw.slice(16).match(/^17(\d{6})/)?.[1];
 if(expiry) {
   const y=2000+Number(expiry.slice(0,2)), m=Number(expiry.slice(2,4)), d=Number(expiry.slice(4,6));
   if(m>=1&&m<=12) { const day=d===0?new Date(Date.UTC(y,m,0)).getUTCDate():d; const v=y+"-"+String(m).padStart(2,"0")+"-"+String(day).padStart(2,"0"); if(daysLeft(v)!==null)result.expiry=v; }
 }
 const lot=parent?raw.match(/\(10\)([^()]+)/)?.[1]:raw.slice(16+(expiry?8:0)).match(/^10([^\x1d]+)/)?.[1];
 if(lot) result.lot=lot;
 return result;
}
