import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  if (await getUser().catch(() => null)) redirect("/");
  const { next } = await searchParams;
  // Só aceita caminhos do próprio site, para ninguém usar o login como ponte para outro.
  const safe = typeof next === "string" && /^\/(?![\/\\])[\w\-/?=&%#.]*$/.test(next) ? next : "/";
  return <div className="gate"><LoginForm next={safe} /></div>;
}
