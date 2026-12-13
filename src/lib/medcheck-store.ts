import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalizeAlerts, type AlertDays, type Medication } from "./medcheck";
import { store } from "./store";

/** Columns sent with lists. The package photo is large and private: it is read one medication at a time. */
const BASE_COLUMNS = "id,name,name_ar,brand,strength,barcode,indications,route,preparation,storage,after_opening,precautions,reference,high_alert,lasa,approved,updated_at,batches";

const g = globalThis as unknown as { __medDb?: SupabaseClient };
export function medDb(){
 const url=process.env.MEDCHECK_SUPABASE_URL, key=process.env.MEDCHECK_SUPABASE_SERVICE_KEY;
 if(!url||!key)throw new Error("Medication database not configured");
 g.__medDb ??= createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 return g.__medDb;
}
export type ListedMedication = Omit<Medication,"package_photo"> & { has_photo: boolean };
async function query(columns:string,approvedOnly:boolean){
 let q=medDb().from("medcheck_medications").select(columns).order("name");
 if(approvedOnly)q=q.eq("approved",true);
 return q;
}
/** has_photo is a generated column (docs/medcheck-audit.sql); without it the list still works and shows no photo flags. */
export async function listMeds(approvedOnly=false):Promise<ListedMedication[]>{
 let {data,error}=await query(BASE_COLUMNS+",has_photo",approvedOnly);
 if(error&&/has_photo/.test(error.message)) ({data,error}=await query(BASE_COLUMNS,approvedOnly));
 if(error)throw error;
 return ((data??[]) as unknown as ListedMedication[]).map(m=>({...m,has_photo:m.has_photo===true}));
}
export async function getMed(id:string):Promise<Medication|null>{
 const {data,error}=await medDb().from("medcheck_medications").select("*").eq("id",id).maybeSingle();
 if(error)throw error;
 return (data as Medication|null)??null;
}
export type AuditEntry = { id?: number; at?: string; action: "create"|"update"|"delete"; medication_id: string; medication_name: string; actor: string; changes: Record<string,unknown> };
/** Append-only history (docs/medcheck-audit.sql). Returns false if the entry could not be written. */
export async function audit(entry: AuditEntry){
 const {error}=await medDb().from("medcheck_audit").insert(entry);
 return !error;
}
export async function listAudit(limit=200):Promise<AuditEntry[]>{
 const {data,error}=await medDb().from("medcheck_audit").select("*").order("at",{ascending:false}).limit(limit);
 if(error)throw error;
 return (data??[]) as AuditEntry[];
}
export async function alertDays():Promise<AlertDays>{
 try{return normalizeAlerts((await store().getSettings()).medcheck_alerts)}catch{return normalizeAlerts(null)}
}
