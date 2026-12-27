"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ListItemText, Menu, MenuItem } from "@mui/material";
import CheckIcon from "@mui/icons-material/CheckRounded";
import { VOTES, voteLabel } from "@/lib/catalog";
import type { Weight } from "@/lib/types";
import { send } from "./api";
import { useToast } from "./Toast";
import VoteIcon from "./VoteIcon";

type Value = 0 | Weight;
interface Props { appid: number; name: string; myVote: Value; owned: boolean; layout?: "menu" | "segmented" }


export default function VoteButton({ appid, name, myVote, owned, layout = "menu" }: Props) {
  const [vote, setVote] = useState<Value>(myVote);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();
  useEffect(() => setVote(myVote), [myVote]);

  async function choose(next: Value) {
    setAnchor(null);
    if (next === vote || busy) return;
    const before = vote;
    setVote(next); // muda na hora e desfaz se o servidor recusar
    setBusy(true);
    try {
      await send("/api/votes", "PUT", { appid, weight: next });
      toast(next ? `Voto em ${name}: ${voteLabel(next).toLowerCase()}` : `Voto em ${name} retirado`);
      startTransition(() => router.refresh());
    } catch (err) {
      setVote(before);
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (owned) return <span className="owned"><CheckIcon fontSize="small" /> Já temos</span>;

  if (layout === "segmented") {
    return (
      <div className="seg" role="group" aria-label={`Seu voto em ${name}`}>
        {[...VOTES].reverse().map((v) => (
          <button key={v.weight} type="button" className="vote" data-w={v.weight} data-on={vote === v.weight} aria-pressed={vote === v.weight} disabled={busy}
            onClick={() => choose(vote === v.weight ? 0 : v.weight)}>
            <VoteIcon weight={v.weight} /> {v.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <>
      <button type="button" className="vote" data-w={vote} data-on={vote !== 0} disabled={busy} aria-haspopup="menu" aria-label={vote ? `Seu voto em ${name}: ${voteLabel(vote)}. Mudar` : `Votar em ${name}`}
        onClick={(e) => setAnchor(e.currentTarget)}>
        <VoteIcon weight={vote} /> {vote ? voteLabel(vote) : "Votar"}
      </button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {VOTES.map((v) => (
          <MenuItem key={v.weight} selected={vote === v.weight} onClick={() => choose(v.weight)} sx={{ gap: 1.5, minHeight: 46 }}>
            <VoteIcon weight={v.weight} /><ListItemText primary={v.label} secondary={v.hint} />
          </MenuItem>
        ))}
        {vote !== 0 && <MenuItem onClick={() => choose(0)} sx={{ minHeight: 46 }}>Retirar voto</MenuItem>}
      </Menu>
    </>
  );
}
