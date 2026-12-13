import { randomUUID } from "node:crypto";
import { isAdmin, unauthorized } from "@/lib/auth";
import { enabled, demo, daysLeft, normalizeBarcode, medicationChanges, type Batch, type Medication } from "@/lib/medcheck";
import { medDb, listMeds, getMed, audit, listAudit, alertDays } from "@/lib/medcheck-store";

/** Only the medication manager (the checklist admin session, held by the ED head nurse) reaches this route. */
const ACTOR = "Head nurse (admin session)";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const strings=["name","name_ar","brand","strength","barcode","indications","route","preparation","storage","after_opening","precautions","reference"] as const;
const noStore={"Cache-Control":"no-store"};

async function guard(){
 if(!enabled)return Response.json({error:"Not available"},{status:404});
 if(demo)return Response.json({error:"Read-only test preview"},{status:403});
 return (await isAdmin())?null:unauthorized();
}

export async function GET(req:Request){
 const denied=await guard();if(denied)return denied;
 const url=new URL(req.url);
 try{
  const photo=url.searchParams.get("photo");
  if(photo!==null){
   if(!UUID.test(photo))return Response.json({error:"Invalid ID"},{status:400});
   const m=await getMed(photo);
   if(!m?.package_photo||!PHOTO.test(m.package_photo))return Response.json({error:"No photo"},{status:404});
   const bytes=Buffer.from(m.package_photo.slice(m.package_photo.indexOf(",")+1),"base64");
   return new Response(new Uint8Array(bytes),{headers:{...noStore,"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff"}});
  }
  if(url.searchParams.has("audit")){
   try{return Response.json(await listAudit(300),{headers:noStore})}
   catch{return Response.json({error:"Audit history unavailable; run docs/medcheck-audit.sql in the medication project"},{status:503})}
  }
  const [items,alerts]=await Promise.all([listMeds(),alertDays()]);
  return Response.json({items,alerts},{headers:noStore});
 }catch{return Response.json({error:"Medication database unavailable"},{status:503})}
}

function parse(raw:unknown){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error();
 const r=raw as Record<string,unknown>;
 const fields=Object.fromEntries(strings.map(k=>[k,typeof r[k]==="string"?(r[k] as string).trim().slice(0,5000):""])) as Pick<Medication,typeof strings[number]>;
 if(!fields.name||!fields.strength||!fields.barcode||fields.barcode.length>100)throw Error();
 fields.barcode=normalizeBarcode(fields.barcode);
 if(r.approved===true&&!fields.reference)throw Error();
 if(!Array.isArray(r.batches)||r.batches.length>500)throw Error();
 const batches:Batch[]=r.batches.map((b:Batch)=>{if(!b||typeof b.lot!=="string"||!b.lot.trim()||typeof b.expiry!=="string"||daysLeft(b.expiry)===null||!Number.isSafeInteger(b.quantity)||b.quantity<0||typeof b.location!=="string")throw Error();return {lot:b.lot.trim().slice(0,100),expiry:b.expiry,quantity:b.quantity,location:b.location.trim().slice(0,300)}});
 if(new Set(batches.map(b=>b.lot+"|"+b.expiry+"|"+b.location)).size!==batches.length)throw Error();
 // package_photo: absent = keep the stored photo, "" = remove it, JPEG data URL = replace it.
 let photo:string|undefined;
 if(typeof r.package_photo==="string"){if(r.package_photo&&(r.package_photo.length>500000||!PHOTO.test(r.package_photo)))throw Error();photo=r.package_photo}
 else if(r.package_photo!==undefined&&r.package_photo!==null)throw Error();
 const id=typeof r.id==="string"&&r.id?r.id:"";
 if(id&&!UUID.test(id))throw Error();
 return {...fields,id,batches,photo,high_alert:r.high_alert===true,lasa:r.lasa===true,approved:r.approved===true};
}

const SAVED_COLUMNS="id,name,name_ar,brand,strength,barcode,indications,route,preparation,storage,after_opening,precautions,reference,high_alert,lasa,approved,updated_at,batches";

export async function POST(req:Request){
 const denied=await guard();if(denied)return denied;
 let input:ReturnType<typeof parse>;
 try{input=parse(await req.json())}catch{return Response.json({error:"Invalid medication or batch details; reference required for approval"},{status:400})}
 try{
  const before=input.id?await getMed(input.id):null;
  if(input.id&&!before)return Response.json({error:"Medication no longer exists; reload the list"},{status:404});
  const {photo,...rest}=input;
  const row:Record<string,unknown>={...rest,id:before?before.id:randomUUID(),updated_at:new Date().toISOString()};
  if(photo!==undefined)row.package_photo=photo;
  const table=medDb().from("medcheck_medications");
  const {data,error}=await (before?table.update(row).eq("id",before.id):table.insert(row)).select(SAVED_COLUMNS).single();
  if(error){
   if(error.code==="23505")return Response.json({error:"This barcode is already registered to another medication / الباركود مسجل لدواء آخر"},{status:409});
   return Response.json({error:"Unable to save / تعذر الحفظ"},{status:503});
  }
  const saved=data as unknown as Medication;
  const logged=await audit({action:before?"update":"create",medication_id:saved.id,medication_name:saved.name+" "+saved.strength,actor:ACTOR,changes:medicationChanges(before,{...saved,package_photo:photo})});
  const has_photo=photo!==undefined?!!photo:!!before?.package_photo;
  return Response.json({...saved,has_photo,audit:logged});
 }catch{return Response.json({error:"Medication database unavailable"},{status:503})}
}

export async function DELETE(req:Request){
 const denied=await guard();if(denied)return denied;
 const id=new URL(req.url).searchParams.get("id")??"";
 if(!UUID.test(id))return Response.json({error:"Missing or invalid ID"},{status:400});
 try{
  const before=await getMed(id);
  if(!before)return Response.json({error:"Not found"},{status:404});
  const {error}=await medDb().from("medcheck_medications").delete().eq("id",id);
  if(error)throw error;
  const logged=await audit({action:"delete",medication_id:id,medication_name:before.name+" "+before.strength,actor:ACTOR,changes:{batches:before.batches.length,approved:before.approved}});
  return Response.json({ok:true,audit:logged});
 }catch{return Response.json({error:"Unable to delete"},{status:503})}
}
