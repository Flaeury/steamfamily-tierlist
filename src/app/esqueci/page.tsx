import type { Metadata } from "next";
import ResetForm from "@/components/ResetForm";

export const metadata: Metadata = { title: "Esqueci a senha" };

export default function ForgotPage() {
  return <div className="gate"><ResetForm /></div>;
}
