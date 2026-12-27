"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Alert, Snackbar } from "@mui/material";

type Show = (text: string, severity?: "success" | "error") => void;
const Ctx = createContext<Show>(() => {});
export const useToast = () => useContext(Ctx);

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ text: string; severity: "success" | "error"; id: number } | null>(null);
  const [open, setOpen] = useState(false);
  const show = useCallback<Show>((text, severity = "success") => {
    setToast({ text, severity, id: Date.now() });
    setOpen(true);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <Snackbar
        key={toast?.id} open={open} autoHideDuration={4500} onClose={(_, reason) => reason !== "clickaway" && setOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }} sx={{ bottom: { xs: 84, md: 24 } }}
      >
        <Alert severity={toast?.severity} variant="filled" onClose={() => setOpen(false)}>{toast?.text}</Alert>
      </Snackbar>
    </Ctx.Provider>
  );
}
