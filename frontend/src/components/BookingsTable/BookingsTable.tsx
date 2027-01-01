import { useEffect, useState } from "react";
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody,
  CircularProgress, Box, IconButton, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Stack, Alert, MenuItem
} from "@mui/material";
import { DeleteOutlined, EditOutlined } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import {
  fetchBookings, deleteBooking, updateBooking,
  type BookingDto
} from "@/api/bookingsApi";
import { useAuth } from "@/context/auth";
import { PAIRS, getPairLabel } from "@/schedule";

export function BookingsTable() {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<BookingDto[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editPair, setEditPair] = useState<number>(1);
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await fetchBookings(1);
      const all = data.items;
      const filtered = isAdmin ? all : all.filter((b) => b.userId === user?.id);
      setItems(filtered);
    } catch (e) {
      setError((e as Error).message || "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin, user?.id]);

  const handleDelete = async (id: string) => {
    try {
      await deleteBooking(id);
      setItems((prev) => prev.filter((b) => b.id !== id));
    } catch (e) {
      alert((e as Error).message || "Ошибка удаления");
    }
  };

  const openEdit = (b: BookingDto) => {
    setEditId(b.id);
    setEditDate(b.startTime.slice(0, 10));
    const d = new Date(b.startTime);
    const hh = String(d.getUTCHours()).padStart(2, "0");
    const mm = String(d.getUTCMinutes()).padStart(2, "0");
    const pair = PAIRS.find((p) => p.start === `${hh}:${mm}`);
    setEditPair(pair?.number ?? 1);
    setEditError(null);
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editId) return;
    setEditError(null);
    if (!editDate || !editPair) {
      setEditError(t("errors.validation"));
      return;
    }
    const pair = PAIRS.find((p) => p.number === editPair) ?? PAIRS[0];
    const start = new Date(`${editDate}T${pair.start}:00.000Z`);
    const end = new Date(`${editDate}T${pair.end}:00.000Z`);
    try {
      setSaving(true);
      const updated = await updateBooking(editId, {
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
      setItems((prev) => prev.map((b) => (b.id === editId ? { ...b, ...updated } : b)));
      setEditOpen(false);
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 409) setEditError(t("errors.conflict"));
      else if (status === 400) setEditError(t("errors.validation"));
      else setEditError(t("errors.generic"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 3, display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  if (error) return <Box sx={{ p: 3 }}><Typography color="error">Не удалось загрузить данные: {error}</Typography></Box>;

  return (
    <>
      <Paper elevation={0} sx={{ borderRadius: 2, overflowX: "auto", border: "1px solid #eef0f3" }}>
        <Table size="small" sx={{ minWidth: 600 }}>
          <TableHead>
            <TableRow>
              <TableCell width={100}>{t("bookings.room")}</TableCell>
              <TableCell>{t("bookings.user")}</TableCell>
              <TableCell>{t("bookings.date")}</TableCell>
              <TableCell>{t("rooms.time")}</TableCell>
              <TableCell width={100} align="center">{t("bookings.actions")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((b) => (
              <TableRow key={b.id} hover>
                <TableCell>{b.room?.code ?? b.roomId}</TableCell>
                <TableCell>{b.user ? `${b.user.lastName} ${b.user.firstName}` : "—"}</TableCell>
                <TableCell>{b.startTime.slice(0, 10)}</TableCell>
                <TableCell>{getPairLabel(b.startTime)}</TableCell>
                <TableCell align="center">
                  <IconButton size="small" title={t("rooms.edit")} onClick={() => openEdit(b)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" title={t("rooms.delete")} onClick={() => handleDelete(b.id)}>
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography color="text.secondary" sx={{ py: 2 }}>{t("bookings.none")}</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("bookings.editTitle")}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label={t("bookings.date")}
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              select
              label={t("rooms.time")}
              value={editPair}
              onChange={(e) => setEditPair(Number(e.target.value))}
              fullWidth
            >
              {PAIRS.map((p) => (
                <MenuItem key={p.number} value={p.number}>
                  {p.number}. {p.start}–{p.end}
                </MenuItem>
              ))}
            </TextField>
            {editError && <Alert severity="error">{editError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>{t("auth.cancel")}</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? t("bookings.saving") : t("bookings.save")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}