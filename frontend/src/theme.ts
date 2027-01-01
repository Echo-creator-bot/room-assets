import { createTheme } from "@mui/material/styles";

export const lightTheme = createTheme({
  palette: {
    mode: "light",
    background: { default: "#F1F3F8", paper: "#ffffff" },
    primary: { main: "#1d4ed8" },
  },
  components: {
    MuiDialogTitle: {
      styleOverrides: {
        root: { color: "#000000" },
      },
    },
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#121212", paper: "#1e1e1e" },
    primary: { main: "#60a5fa" },
    text: { primary: "#e5e7eb", secondary: "#9ca3af" },
  },
  components: {
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { color: "#e5e7eb" },
      },
    },
  },
});