import { Suspense } from "react";
import Header from "@/components/Header";
import ScrollTop from "@/components/ScrollTop";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/session";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  let pending = 0;
  if (user.is_admin) {
    const { count } = await db().from("users").select("id", { count: "exact", head: true }).eq("approved", false);
    pending = count ?? 0;
  }
  return (
    <>
      <Suspense><ScrollTop /></Suspense>
      <Header user={user} pending={pending} />
      <main className="wrap">{children}</main>
    </>
  );
}
