import { useState, useEffect } from "react";
import { Container, Box, Typography } from "@mui/material";
import { Header } from "@/components/Header";
import { RoomsTable } from "@/components/RoomsTable";
import { BookingsTable } from "@/components/BookingsTable";
import { BookingForm } from "@/components/BookingForm";
import { AuthDialog } from "@/components/AuthDialog";
import { Settings } from "@/components/Settings";
import { useAuth } from "@/context/auth";

import "./App.css";

function App() {
  const { isAuthenticated } = useAuth();
  const [active, setActive] = useState("catalog");
  const [refreshKey, setRefreshKey] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [bookRoomId, setBookRoomId] = useState<string | undefined>(undefined);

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
    <>
      <Header
        activeNavId={active}
        onNavigate={handleNavigate}
        onLogoClick={() => setActive("about")}
        onAuthClick={() => setAuthOpen(true)}
        onProfileClick={() => setActive("settings")}
      />
      <Container maxWidth="lg">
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
              <Typography variant="h4" sx={{ mb: 2 }}>Room Booking</Typography>
              <Typography sx={{ mb: 1 }}>
                Room Booking — это сервис для бронирования аудиторий в университете.
              </Typography>
              <Typography sx={{ mb: 1 }}>
                Студенты и преподаватели могут находить свободные аудитории, бронировать их на нужное время,
                а администраторы — управлять каталогом аудиторий и всеми бронированиями.
              </Typography>
              <Typography>
                Сервис проверяет пересечения по времени: одну и ту же аудиторию нельзя забронировать
                на пересекающийся интервал.
              </Typography>
            </Box>
          )}
        </Box>
      </Container>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}

export default App;