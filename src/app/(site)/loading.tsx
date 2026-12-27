import { GridSkeleton } from "@/components/GameCard";

export default function Loading() {
  return (
    <>
      <div className="skeleton" style={{ height: 40, width: 240, marginBottom: 20 }} />
      <GridSkeleton />
    </>
  );
}
