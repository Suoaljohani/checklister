import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Medication } from "./medcheck";
export function medDb(){
 const url=process.env.MEDCHECK_SUPABASE_URL, key=process.env.MEDCHECK_SUPABASE_SERVICE_KEY;
 if(!url||!key)throw new Error("Medication database not configured");
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export async function listMeds(approvedOnly=false):Promise<Medication[]>{
 let q=medDb().from("medcheck_medications").select("*").order("name");
 if(approvedOnly)q=q.eq("approved",true);
 const {data,error}=await q;
 if(error)throw error;
 return (data??[]) as Medication[];
}
