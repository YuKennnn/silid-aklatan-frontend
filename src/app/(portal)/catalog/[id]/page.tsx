import { notFound } from "next/navigation";
import { BookDetailView } from "@/features/catalog/BookDetailView";

interface BookDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { id } = await params;
  const parsedId = Number(id);
  if (!Number.isInteger(parsedId) || parsedId < 1 || parsedId > 2_147_483_647) {
    notFound();
  }
  return <BookDetailView bookId={parsedId} />;
}
