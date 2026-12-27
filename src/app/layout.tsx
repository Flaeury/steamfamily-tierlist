import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { CssBaseline, ThemeProvider } from "@mui/material";
import "@fontsource-variable/figtree";
import "./globals.css";
import { steamTheme } from "./theme";
import { SITE, TAGLINE } from "@/lib/site";
import ToastProvider from "@/components/Toast";

export const metadata: Metadata = {
  title: { default: SITE, template: `%s | ${SITE}` },
  description: TAGLINE,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#171d25", viewportFit: "cover", interactiveWidget: "resizes-content" };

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
