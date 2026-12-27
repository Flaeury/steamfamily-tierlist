import type { Person } from "@/lib/types";

export default function Face({ person, big }: { person: Person | null; big?: boolean }) {
  const name = person?.username ?? "Ex-membro";
  return (
    <span className={big ? "face big" : "face"} title={name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {person?.avatar_url ? <img src={person.avatar_url} alt="" loading="lazy" /> : [...name][0]?.toUpperCase()}
    </span>
  );
}
