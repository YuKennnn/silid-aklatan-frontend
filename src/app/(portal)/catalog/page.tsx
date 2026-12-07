import { Suspense } from "react";
import { CatalogBrowser } from "@/features/catalog/CatalogBrowser";

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5" aria-busy="true">
          <div className="skeleton h-9 w-40" />
          <div className="skeleton h-14 w-full rounded-xl" />
        </div>
      }
    >
      <CatalogBrowser />
    </Suspense>
  );
}
