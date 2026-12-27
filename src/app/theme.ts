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
  typography: { fontFamily: "Barlow, 'Segoe UI', Arial, sans-serif", fontSize: 15 },
  shape: { borderRadius: 4 },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { textTransform: "none", fontWeight: 600, minHeight: 40 } },
    },
  },
});
