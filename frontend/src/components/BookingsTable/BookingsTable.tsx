import { useEffect, useState } from "react";
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody,
  CircularProgress, Box, IconButton, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Stack, Alert
} from "@mui/material";
import { DeleteOutlined, EditOutlined } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import {
  fetchBookings, deleteBooking, updateBooking,
  type BookingDto
} from "@/api/bookingsApi";
import { useAuth } from "@/context/auth";

function formatLocal(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BookingsTable() {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<BookingDto[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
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
    setEditStart(b.startTime.slice(0, 16));
    setEditEnd(b.endTime.slice(0, 16));
    setEditError(null);
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editId) return;
    setEditError(null);
    if (!editStart || !editEnd) {
      setEditError(t("bookings.none"));
      return;
    }
    const start = new Date(editStart);
    const end = new Date(editEnd);
    if (start >= end) {
      setEditError(t("bookings.none"));
      return;
    }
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
    }finally {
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
              <TableCell>{t("bookings.start")}</TableCell>
              <TableCell>{t("bookings.end")}</TableCell>
              <TableCell width={100} align="center">{t("bookings.actions")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((b) => (
              <TableRow key={b.id} hover>
                <TableCell>{b.room?.code ?? b.roomId}</TableCell>
                <TableCell>{b.user ? `${b.user.lastName} ${b.user.firstName}` : "—"}</TableCell>
                <TableCell>{formatLocal(b.startTime)}</TableCell>
                <TableCell>{formatLocal(b.endTime)}</TableCell>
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
              label={t("bookings.start")}
              type="datetime-local"
              value={editStart}
              onChange={(e) => setEditStart(e.target.value)}
              fullWidth
            />
            <TextField
              label={t("bookings.end")}
              type="datetime-local"
              value={editEnd}
              onChange={(e) => setEditEnd(e.target.value)}
              fullWidth
            />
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