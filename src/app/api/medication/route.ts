import { enabled, demo, publicMedication } from "@/lib/medcheck";
import { listMeds } from "@/lib/medcheck-store";
import { currentEmployee, isAdmin } from "@/lib/auth";
import { demoMedication } from "@/lib/medcheck-demo";
export async function GET(){
 if(!enabled)return Response.json({error:"Not available"},{status:404});
 try {
  if(demo){if(process.env.VERCEL_ENV!=="preview")return Response.json({error:"Demo disabled"},{status:404});return Response.json([publicMedication(demoMedication())],{headers:{"Cache-Control":"no-store"}});}
  if(!(await currentEmployee()) && !(await isAdmin()))return Response.json({error:"Staff sign-in required"},{status:401});
  return Response.json((await listMeds(true)).map(publicMedication),{headers:{"Cache-Control":"no-store"}});
 } catch {return Response.json({error:"Medication library unavailable"},{status:503});}
}
