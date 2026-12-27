"use client";
import { createTheme } from "@mui/material/styles";

export const steamTheme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#66c0f4", contrastText: "#0b1a26" },
    success: { main: "#a4d007" },
    error: { main: "#ff7b72" },
    background: { default: "#1b2838", paper: "#213040" },
    text: { primary: "#dfe6ec", secondary: "#9fb1c1" },
  },
  typography: { fontFamily: "'Figtree Variable', 'Segoe UI', Arial, sans-serif", fontSize: 15 },
  shape: { borderRadius: 14 },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: "none", fontWeight: 650, minHeight: 44, borderRadius: 999, paddingInline: 20 } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 24, border: "1px solid rgba(102, 192, 244, 0.14)" } } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 18, marginTop: 6, border: "1px solid rgba(102, 192, 244, 0.14)" }, list: { padding: 6 } } },
    MuiMenuItem: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 14 } } },
  },
});
