"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextField } from "@mui/material";
import { send } from "./api";
import { useToast } from "./Toast";

/** A admin diz de qual pessoa do site é cada conta da Steam. */
export default function AccountOwner({ id, owner, people }: { id: string; owner: string | null; people: { id: string; username: string }[] }) {
  const [value, setValue] = useState(owner ?? "");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  async function change(next: string) {
    const before = value;
    setValue(next);
    setBusy(true);
    try {
      await send("/api/admin/steam", "PUT", { id, userId: next || null });
      toast(next ? `Conta ligada a ${people.find((p) => p.id === next)?.username}` : "Conta sem dono no site");
      router.refresh();
    } catch (err) {
      setValue(before);
      toast((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <TextField select size="small" label="De quem é?" value={value} disabled={busy} onChange={(e) => change(e.target.value)} sx={{ width: 190 }}
      slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}>
      <option value="">Ninguém do site</option>
      {people.map((p) => <option key={p.id} value={p.id}>{p.username}</option>)}
    </TextField>
  );
}
