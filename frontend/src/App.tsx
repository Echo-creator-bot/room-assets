import { useState, useEffect } from "react";
import { Container, Box, Typography, ThemeProvider, CssBaseline } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Header } from "@/components/Header";
import { RoomsTable } from "@/components/RoomsTable";
import { BookingsTable } from "@/components/BookingsTable";
import { BookingForm } from "@/components/BookingForm";
import { AuthDialog } from "@/components/AuthDialog";
import { Settings } from "@/components/Settings";
import { useAuth } from "@/context/auth";
import { lightTheme, darkTheme } from "@/theme";

import "./App.css";

function App() {
  const { user, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const [active, setActive] = useState("catalog");
  const [refreshKey, setRefreshKey] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [bookRoomId, setBookRoomId] = useState<string | undefined>(undefined);

  const themeMode = user?.theme === "dark" ? "dark" : "light";
  const theme = themeMode === "dark" ? darkTheme : lightTheme;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (token) {
      const apiUrl = import.meta.env.VITE_API_URL ?? "/api";
      fetch(`${apiUrl}/auth/verify-email?token=${token}`)
        .then((r) => {
          if (r.ok) {
            alert("Email подтверждён! Теперь можно войти.");
            window.history.replaceState({}, "", window.location.pathname);
          } else {
            alert("Ошибка подтверждения");
          }
        })
        .catch(() => alert("Ошибка подтверждения"));
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated && (active === "settings" || active === "bookings")) {
      setActive("catalog");
    }
  }, [isAuthenticated, active]);

  const handleNavigate = (id: string) => {
    if ((id === "bookings" || id === "settings") && !isAuthenticated) {
      setAuthOpen(true);
      return;
    }
    if (id === "catalog") setRefreshKey((k) => k + 1);
    setActive(id);
  };

  const handleBookFromCatalog = (roomId: string) => {
    if (!isAuthenticated) {
      setAuthOpen(true);
      return;
    }
    setBookRoomId(roomId);
    setActive("bookings");
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Header
        activeNavId={active}
        onNavigate={handleNavigate}
        onLogoClick={() => setActive("about")}
        onAuthClick={() => setAuthOpen(true)}
        onProfileClick={() => setActive("settings")}
      />
      <Container maxWidth="lg" sx={{ px: { xs: 1, sm: 2 } }}>
        <Box sx={{ my: 2 }}>
          {active === "catalog" && <RoomsTable onBook={handleBookFromCatalog} refreshKey={refreshKey} />}
          {active === "bookings" && (
            <>
              <BookingForm
                initialRoomId={bookRoomId}
                onCreated={() => {
                  setRefreshKey((k) => k + 1);
                  setBookRoomId(undefined);
                }}
              />
              <Box sx={{ my: 2 }}>
                <BookingsTable key={refreshKey} />
              </Box>
            </>
          )}
          {active === "settings" && <Settings />}
          {active === "about" && (
            <Box sx={{ p: 3 }}>
              <Typography variant="h4" sx={{ mb: 2 }}>{t("about.title")}</Typography>
              <Typography sx={{ mb: 1 }}>{t("about.text1")}</Typography>
              <Typography sx={{ mb: 1 }}>{t("about.text2")}</Typography>
              <Typography sx={{ mb: 1 }}>{t("about.text3")}</Typography>
              <Typography>{t("about.text4")}</Typography>
            </Box>
          )}
        </Box>
      </Container>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </ThemeProvider>
  );
}

export default App;