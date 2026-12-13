import { randomUUID } from "node:crypto";
import { isAdmin, unauthorized } from "@/lib/auth";
import { enabled, demo, daysLeft, normalizeBarcode, type Batch, type Medication } from "@/lib/medcheck";
import { medDb, listMeds } from "@/lib/medcheck-store";
const strings=["name","name_ar","brand","strength","barcode","indications","route","preparation","storage","after_opening","precautions","reference"] as const;
async function guard(){if(demo)return Response.json({error:"Read-only test preview"},{status:403});return !enabled?Response.json({error:"Not available"},{status:404}):!(await isAdmin())?unauthorized():null}
export async function GET(){const denied=await guard();if(denied)return denied;try{return Response.json(await listMeds(),{headers:{"Cache-Control":"no-store"}})}catch{return Response.json({error:"Medication database unavailable"},{status:503})}}
export async function POST(req:Request){
 const denied=await guard();if(denied)return denied;
 try{
  const raw=await req.json();if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error();
  const fields=Object.fromEntries(strings.map(k=>[k,typeof raw[k]==="string"?raw[k].trim().slice(0,5000):""])) as Pick<Medication,typeof strings[number]>;
  if(!fields.name||!fields.strength||!fields.barcode||fields.barcode.length>100)throw Error();
  fields.barcode=normalizeBarcode(fields.barcode);
  if(raw.approved===true&&!fields.reference)throw Error();
  if(!Array.isArray(raw.batches)||raw.batches.length>500)throw Error();
  const batches:Batch[]=raw.batches.map((b:Batch)=>{if(!b||typeof b.lot!=="string"||!b.lot.trim()||daysLeft(b.expiry)===null||!Number.isSafeInteger(b.quantity)||b.quantity<0||typeof b.location!=="string")throw Error();return {lot:b.lot.trim().slice(0,100),expiry:b.expiry,quantity:b.quantity,location:b.location.slice(0,300)}});
  if(new Set(batches.map(b=>b.lot+"|"+b.expiry+"|"+b.location)).size!==batches.length)throw Error();
  const photo=typeof raw.package_photo==="string"?raw.package_photo:"";
  if(photo&&(photo.length>500000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)))throw Error();
  const row={...fields,package_photo:photo,id:typeof raw.id==="string"&&/^[0-9a-f-]{36}$/i.test(raw.id)?raw.id:randomUUID(),batches,high_alert:raw.high_alert===true,lasa:raw.lasa===true,approved:raw.approved===true,updated_at:new Date().toISOString()};
  const {data,error}=await medDb().from("medcheck_medications").upsert(row,{onConflict:"id"}).select().single();
  if(error)return Response.json({error:"Unable to save; check duplicate barcode and database configuration"},{status:409});
  return Response.json(data);
 }catch{return Response.json({error:"Invalid medication or batch details; reference required for approval"},{status:400})}
}
export async function DELETE(req:Request){
 const denied=await guard();if(denied)return denied;
 const id=new URL(req.url).searchParams.get("id");
 if(!id)return Response.json({error:"Missing ID"},{status:400});
 try{const {error}=await medDb().from("medcheck_medications").delete().eq("id",id);if(error)throw error;return Response.json({ok:true})}catch{return Response.json({error:"Unable to delete"},{status:503})}
}
