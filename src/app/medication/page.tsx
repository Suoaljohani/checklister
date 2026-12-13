import { notFound } from "next/navigation";
import { enabled } from "@/lib/medcheck";
import { MedicationView } from "./view";
export default function Page(){if(!enabled)notFound();return <MedicationView/>}
