import { Suspense } from "react";
import { StaffCatalogView } from "@/features/staff/StaffCatalogView";

export default function StaffCatalogPage() {
  return (
    <Suspense
      fallback={<div className="skeleton h-64 w-full rounded-xl" aria-busy="true" />}
    >
      <StaffCatalogView />
    </Suspense>
  );
}
