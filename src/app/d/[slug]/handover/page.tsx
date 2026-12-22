import { Suspense } from "react";
import { HandoverScreen } from "./handover-screen";

export const metadata = { title: "Shift endorsement" };

export default function Page() {
  return (
    <Suspense>
      <HandoverScreen />
    </Suspense>
  );
}
