import type { Metadata } from "next";
import Profile from "@/components/Profile";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function ProfilePage() {
  return <Profile user={await requirePageUser()} />;
}
