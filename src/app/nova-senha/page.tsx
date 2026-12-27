import type { Metadata } from "next";
import { redirect } from "next/navigation";
import NewPasswordForm from "@/components/NewPasswordForm";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Criar sua senha" };

export default async function NewPasswordPage() {
  const user = await getUser();
  if (!user) redirect("/login?sair=1");
  if (!user.must_change) redirect("/");
  return <div className="gate"><NewPasswordForm username={user.username} /></div>;
}
