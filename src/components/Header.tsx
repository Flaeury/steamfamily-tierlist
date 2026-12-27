"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Divider, IconButton, Menu, MenuItem } from "@mui/material";
import HomeIcon from "@mui/icons-material/HomeRounded";
import ExploreIcon from "@mui/icons-material/ExploreRounded";
import LeaderboardIcon from "@mui/icons-material/LeaderboardRounded";
import SportsEsportsIcon from "@mui/icons-material/SportsEsportsRounded";
import ForumIcon from "@mui/icons-material/ForumRounded";
import type { CurrentUser } from "@/lib/session";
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

export function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
      <rect x="2" y="17" width="8" height="12" rx="4" fill="#7bd88f" />
      <rect x="12" y="4" width="8" height="25" rx="4" fill="#66c0f4" />
      <rect x="22" y="11" width="8" height="18" rx="4" fill="#f2b34c" />
    </svg>
  );
}

export default function Header({ user, pending }: { user: CurrentUser; pending: number }) {
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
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
          <Link href="/" className="logo" aria-label="Tier List da Família, início"><Logo /><span>Tier List da Família</span></Link>
          <nav className="nav" aria-label="Principal">
            {NAV.map((n) => <Link key={n.href} href={n.href} aria-current={current(n.href)}>{n.label}</Link>)}
          </nav>
          <Search />
          <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Sua conta" sx={{ p: 0.25 }}>
            <Badge badgeContent={pending} color="error"><Face person={user} big /></Badge>
          </IconButton>
          <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
            <MenuItem disabled>{user.username}</MenuItem>
            <MenuItem onClick={() => go("/perfil")}>Meu perfil</MenuItem>
            {user.is_admin && <MenuItem onClick={() => go("/admin")}>Administração{pending > 0 && ` (${pending} esperando)`}</MenuItem>}
            <Divider />
            <MenuItem onClick={logout}>Sair</MenuItem>
          </Menu>
        </div>
      </header>
      <nav className="bottom" aria-label="Principal">
        {NAV.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={current(href)}><span><Icon /></span>{label}</Link>)}
      </nav>
    </>
  );
}
