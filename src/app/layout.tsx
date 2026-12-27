import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { CssBaseline, ThemeProvider } from "@mui/material";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow/700.css";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import { steamTheme } from "./theme";
import ToastProvider from "@/components/Toast";

export const metadata: Metadata = {
  title: { default: "Tier List da Família", template: "%s | Tier List da Família" },
  description: "O ranking dos próximos jogos da nossa família Steam",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#171d25", viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="pt-BR">
      <body>
        <AppRouterCacheProvider options={{ nonce }}>
          <ThemeProvider theme={steamTheme}>
            <CssBaseline />
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
