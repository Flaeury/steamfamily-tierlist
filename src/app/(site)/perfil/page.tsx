import type { Metadata } from "next";
import Authenticator from "@/components/Authenticator";
import ConfirmButton from "@/components/ConfirmButton";
import Profile from "@/components/Profile";
import SteamLink from "@/components/SteamLink";
import { db, must } from "@/lib/db";
import { dateTime, plural } from "@/lib/format";
import { family } from "@/lib/family";
import { requirePageUser } from "@/lib/session";
import { gameCounter } from "@/lib/shelf";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function ProfilePage() {
  const user = await requirePageUser();
  const [security, steam] = await Promise.all([
    db().from("users").select("totp_enabled").eq("id", user.id).single().then((r) => must(r) as { totp_enabled: boolean }),
    db().from("steam_accounts").select("name, appids, status, synced_at").eq("user_id", user.id).maybeSingle().then((r) => must(r) as { name: string; appids: number[]; status: string; synced_at: string | null } | null),
  ]);
  const count = await gameCounter(await family());
  return (
    <>
      <div className="page-head"><h1>Meu perfil</h1></div>
      <div className="profile">
        <Profile user={user} />
        <div className="stack">
          <section className="panel composer" id="steam">
            <h2>Minha Steam</h2>
            {steam ? (
              <>
                <p><b>{steam.name || "Conta ligada"}</b>: {plural(count(steam.appids), "jogo", "jogos")} na biblioteca da família.</p>
                {steam.status === "privada" && <p className="mid">Seus jogos estão privados. Na Steam: Editar perfil, Privacidade, e deixe “Detalhes dos jogos” como Público.</p>}
                <p className="muted small">{steam.synced_at ? `Atualizada em ${dateTime(steam.synced_at)}. ` : ""}Os jogos novos entram sozinhos, algumas horas depois da compra.</p>
                <ConfirmButton label="Desligar conta" color="error" url="/api/auth/steam" method="DELETE" done="Conta da Steam desligada"
                  confirm={{ title: "Desligar sua Steam?", text: "Os jogos que só você tem saem da biblioteca da família." }} />
              </>
            ) : (
              <>
                <p>Cole o link do seu perfil e o site descobre sozinho os jogos que você já tem. Não precisa de senha, só deixar “Detalhes dos jogos” como Público na privacidade da Steam.</p>
                <SteamLink />
              </>
            )}
          </section>
          <Authenticator enabled={security.totp_enabled} />
        </div>
      </div>
    </>
  );
}
