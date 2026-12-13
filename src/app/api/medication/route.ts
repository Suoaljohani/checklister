import { enabled, publicMedication } from "@/lib/medcheck";
import { listMeds } from "@/lib/medcheck-store";
import { accountsRequired, currentEmployee, isAdmin } from "@/lib/auth";
export const dynamic="force-dynamic";
export async function GET(){
 if(!enabled)return Response.json({error:"Not available"},{status:404});
 try {
  if(await accountsRequired() && !(await currentEmployee()) && !(await isAdmin()))return Response.json({error:"Staff sign-in required"},{status:401});
  return Response.json((await listMeds(true)).map(publicMedication),{headers:{"Cache-Control":"no-store"}});
 } catch {return Response.json({error:"Medication library unavailable"},{status:503});}
}
