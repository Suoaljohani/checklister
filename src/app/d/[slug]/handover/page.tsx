import { Suspense } from "react";
import { HandoverScreen } from "./handover-screen";

export const metadata = { title: "تسليم الشفت" };

export default function Page() {
  return (
    <Suspense>
      <HandoverScreen />
    </Suspense>
  );
}
