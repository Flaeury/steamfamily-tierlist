import type { Metadata } from "next";
import RegisterForm from "@/components/RegisterForm";

export const metadata: Metadata = { title: "Pedir acesso" };

export default function RegisterPage() {
  return <div className="gate"><RegisterForm /></div>;
}
