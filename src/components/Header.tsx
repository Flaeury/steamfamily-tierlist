"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge, Divider, IconButton, Menu, MenuItem } from "@mui/material";
import HomeIcon from "@mui/icons-material/HomeRounded";
import ExploreIcon from "@mui/icons-material/ExploreRounded";
import LeaderboardIcon from "@mui/icons-material/LeaderboardRounded";
import SportsEsportsIcon from "@mui/icons-material/SportsEsportsRounded";
import ForumIcon from "@mui/icons-material/ForumRounded";
import type { CurrentUser } from "@/lib/session";
import { SITE } from "@/lib/site";
import { send } from "./api";
import Face from "./Face";
import Search from "./Search";
import { useToast } from "./Toast";

const NAV = [
  { href: "/", label: "Início", Icon: HomeIcon },
  { href: "/explorar", label: "Explorar", Icon: ExploreIcon },
  { href: "/ranking", label: "Ranking", Icon: LeaderboardIcon },
  { href: "/biblioteca", label: "Biblioteca", Icon: SportsEsportsIcon },
  { href: "/conversas", label: "Conversas", Icon: ForumIcon },
];

/** Controle com um coração no lugar do botão: o jogo que a família mais quer. */
export function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden>
      <path d="M10.2 7h11.6c4.3 0 6.6 3 7.3 7.200l.8 5.400c.5 3-1.200 5.400-3.700 5.400-1.700 0-2.900-.9-3.900-2.300l-1.300-1.800a2 2 0 0 0-1.600-.8h-4.800a2 2 0 0 0-1.600.8l-1.300 1.800C8.700 24.100 7.500 25 5.800 25c-2.500 0-4.200-2.400-3.700-5.400l.8-5.400C3.600 10 5.900 7 10.2 7Z" fill="#66c0f4" />
      <path d="M10.5 10.400v5.200M7.900 13h5.200" stroke="#14202c" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M21.3 16.700c-2.7-1.7-3.9-3-3.9-4.500a2.1 2.1 0 0 1 3.9-1.1 2.1 2.1 0 0 1 3.9 1.100c0 1.5-1.2 2.8-3.9 4.500Z" fill="#ff5f93" stroke="#14202c" strokeWidth="1.1" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}

export default function Header({ user, pending }: { user: CurrentUser; pending: number }) {
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [fresh, setFresh] = useState(false);

  // Bolinha em "Conversas" quando alguém falou depois da última visita.
  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (document.hidden) return;
      if (path === "/conversas") return setFresh(false);
      try {
        const res = await fetch("/api/chat?aviso=1");
        if (!res.ok) return;
        const { last } = await res.json();
        let seen = "";
        try { seen = localStorage.getItem("chat-visto") ?? ""; } catch {}
        if (alive) setFresh(!!last && last.user_id !== user.id && (!seen || Date.parse(last.created_at) > Date.parse(seen)));
      } catch {}
    };
    check();
    const timer = setInterval(check, 60_000);
    return () => { alive = false; clearInterval(timer); };
  }, [path, user.id]);
  const current = (href: string) => ((href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined);
  const go = (href: string) => { setAnchor(null); router.push(href); };

  async function logout() {
    try {
      await send("/api/auth/logout", "POST");
      window.location.assign("/login");
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <Link href="/" className="logo" aria-label={`${SITE}, início`}><Logo /><span>{SITE}</span></Link>
          <nav className="nav" aria-label="Principal">
            {NAV.map((n) => <Link key={n.href} href={n.href} aria-current={current(n.href)}>{n.label}{fresh && n.href === "/conversas" && <i className="dot" role="img" aria-label="Mensagens novas" />}</Link>)}
          </nav>
          <Search />
          <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Sua conta" sx={{ p: 0.25 }}>
            <Badge badgeContent={pending} color="error"><Face person={user} big /></Badge>
          </IconButton>
          <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
            <MenuItem disabled>{user.username}</MenuItem>
            <MenuItem onClick={() => go(`/pessoa/${user.id}`)}>Meu perfil</MenuItem>
            <MenuItem onClick={() => go("/perfil")}>Editar perfil</MenuItem>
            {user.is_admin && <MenuItem onClick={() => go("/admin")}>Administração{pending > 0 && ` (${pending} esperando)`}</MenuItem>}
            <Divider />
            <MenuItem onClick={logout}>Sair</MenuItem>
          </Menu>
        </div>
      </header>
      <nav className="bottom" aria-label="Principal">
        {NAV.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={current(href)}><span><Icon />{fresh && href === "/conversas" && <i className="dot" role="img" aria-label="Mensagens novas" />}</span>{label}</Link>)}
      </nav>
    </>
  );
}
