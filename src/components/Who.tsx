import Link from "next/link";
import type { Person } from "@/lib/types";
import Face from "./Face";

/** Foto e nome que levam ao perfil da pessoa. */
export default function Who({ person }: { person: Person | null }) {
  if (!person) return <><Face person={null} /><b>Ex-membro</b></>;
  return <Link href={`/pessoa/${person.id}`} className="who"><Face person={person} /><b>{person.username}</b></Link>;
}
