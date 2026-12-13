import { enabled, demo, publicMedication, DEFAULT_ALERTS } from "@/lib/medcheck";
import { listMeds, alertDays } from "@/lib/medcheck-store";
import { currentEmployee, isAdmin } from "@/lib/auth";
import { demoMedication } from "@/lib/medcheck-demo";
const noStore={"Cache-Control":"no-store"};
/**
 * Staff library: approved medications only, read-only, any time of day (no shift check).
 * The projection drops quantities, storage locations and package photos.
 */
export async function GET(){
 if(!enabled)return Response.json({error:"Not available"},{status:404});
 try {
  if(demo){if(process.env.VERCEL_ENV!=="preview")return Response.json({error:"Demo disabled"},{status:404});return Response.json({items:[publicMedication(demoMedication())],alerts:DEFAULT_ALERTS},{headers:noStore});}
  if(!(await currentEmployee()) && !(await isAdmin()))return Response.json({error:"Staff sign-in required"},{status:401});
  const [items,alerts]=await Promise.all([listMeds(true),alertDays()]);
  return Response.json({items:items.map(publicMedication),alerts},{headers:noStore});
 } catch {return Response.json({error:"Medication library unavailable"},{status:503});}
}
