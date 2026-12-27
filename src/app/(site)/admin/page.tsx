import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AllowForm from "@/components/AllowForm";
import ConfirmButton from "@/components/ConfirmButton";
import Face from "@/components/Face";
import { db, must } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import type { Person } from "@/lib/types";

export const metadata: Metadata = { title: "Administração" };

interface Row extends Person { approved: boolean; is_admin: boolean; created_at: string | null }

export default async function Admin() {
  const user = await requirePageUser();
  if (!user.is_admin) notFound();
  const [users, blocked, allowed] = await Promise.all([
    db().from("users").select("id, username, avatar_url, approved, is_admin, created_at").order("created_at", { ascending: false }).then((r) => must(r) as Row[]),
    db().from("blocked_games").select("appid, name").order("name").then((r) => must(r) as { appid: number; name: string }[]),
    db().from("allowed_games").select("appid, name").order("name").then((r) => must(r) as { appid: number; name: string }[]),
  ]);
  const pending = users.filter((u) => !u.approved);
  const members = users.filter((u) => u.approved);

  const row = (u: Row, actions: React.ReactNode) => (
    <div key={u.id} className="panel hero-row">
      <Face person={u} big />
      <div><b>{u.username}</b><p className="small muted">{u.is_admin ? "Admin" : u.created_at ? `Cadastro em ${shortDate(u.created_at)}` : ""}</p></div>
      <div className="hero-row" style={{ marginLeft: "auto" }}>{actions}</div>
    </div>
  );
  const games = (list: { appid: number; name: string }[], label: string, done: string) => (
    <div className="stack">
      {list.map((g) => (
        <div key={g.appid} className="hero-row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
          <span>{g.name || `Jogo ${g.appid}`}</span>
          <ConfirmButton label={label} url="/api/admin/games" method="POST" body={{ appid: g.appid, action: "restore" }} done={done} />
        </div>
      ))}
    </div>
  );

  return (
    <>
      <div className="page-head"><h1>Administração</h1></div>
      <section>
        <div className="section-head"><h2>Esperando sua aprovação{pending.length > 0 && ` (${pending.length})`}</h2></div>
        <div className="stack">
          {!pending.length && <p className="muted">Ninguém na fila. Quem se cadastrar aparece aqui e só entra depois do seu sim.</p>}
          {pending.map((u) => row(u, <>
            <ConfirmButton label="Aprovar" variant="contained" url="/api/admin/users" method="PATCH" body={{ userId: u.id, approved: true }} done={`${u.username} já pode entrar`} />
            <ConfirmButton label="Recusar" color="error" url="/api/admin/users" method="DELETE" body={{ userId: u.id }} done="Cadastro recusado"
              confirm={{ title: `Recusar ${u.username}?`, text: "O cadastro, os votos e as mensagens dessa conta são apagados de vez." }} />
          </>))}
        </div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Quem está na família</h2></div>
        <div className="stack">
          {members.map((u) => row(u, !u.is_admin && <>
            <ConfirmButton label="Suspender" color="warning" url="/api/admin/users" method="PATCH" body={{ userId: u.id, approved: false }} done={`${u.username} foi suspenso`}
              confirm={{ title: `Suspender ${u.username}?`, text: "A pessoa sai do site na hora e volta para a fila de aprovação. Os votos param de contar, mas nada é apagado." }} />
            <ConfirmButton label="Remover" color="error" url="/api/admin/users" method="DELETE" body={{ userId: u.id }} done="Conta removida"
              confirm={{ title: `Remover ${u.username}?`, text: "A conta, os votos, as avaliações e as mensagens são apagados de vez. Não dá para desfazer." }} />
          </>))}
        </div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Filtro de jogos</h2></div>
        <div className="stack">
          <div className="panel stack">
            <p>DLCs, trilhas sonoras, demos e jogos adultos já ficam de fora sozinhos. Se o filtro barrar um jogo normal, libere aqui pelo link da Steam.</p>
            <AllowForm />
            {allowed.length > 0 && <><b>Liberados por você</b>{games(allowed, "Desfazer", "Exceção desfeita")}</>}
          </div>
          <details className="panel"><summary style={{ cursor: "pointer", fontWeight: 600 }}>Bloqueados por você ({blocked.length})</summary><div style={{ marginTop: 12 }}>{games(blocked, "Desbloquear", "Jogo desbloqueado")}</div></details>
        </div>
      </section>
    </>
  );
}
