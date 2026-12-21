import { useEffect, useState } from "react";
import {
  Paper, Stack, TextField, Button, Typography, MenuItem, Alert, Box
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { fetchRooms, type RoomDto } from "@/api/roomsApi";
import { createBooking } from "@/api/bookingsApi";
import { useAuth } from "@/context/auth";

interface Props {
  initialRoomId?: string;
  onCreated?: () => void;
}

export function BookingForm({ initialRoomId, onCreated }: Props) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [rooms, setRooms] = useState<RoomDto[]>([]);
  const [roomId, setRoomId] = useState(initialRoomId ?? "");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchRooms(1).then((data) => setRooms(data.items)).catch(() => {});
  }, []);

  useEffect(() => {
    if (initialRoomId) setRoomId(initialRoomId);
  }, [initialRoomId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user) {
      setError(t("errors.unauthorized"));
      return;
    }
    if (!roomId || !date) {
      setError(t("errors.validation"));
      return;
    }

    const start = new Date(`${date}T00:00:00.000Z`);
    const end = new Date(`${date}T23:59:59.999Z`);

    try {
      setSubmitting(true);
      await createBooking({
        roomId,
        userId: user.id,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
      setSuccess(t("bookings.created"));
      setDate(new Date().toISOString().slice(0, 10));
      onCreated?.();
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 409) setError(t("errors.conflict"));
      else if (status === 400) setError(t("errors.validation"));
      else setError(t("errors.generic"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: "1px solid #eef0f3" }}>
      <Typography variant="h6" sx={{ mb: 2 }}>{t("bookings.title")}</Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            select
            label={t("bookings.room")}
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            fullWidth
          >
            {rooms.map((r) => (
              <MenuItem key={r.id} value={r.id}>
                {r.code} — {i18n.language === "en" ? (r.nameEn || r.name) : r.name}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label={t("bookings.date")}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            fullWidth
          />

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}

          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? t("bookings.creating") : t("bookings.create")}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}