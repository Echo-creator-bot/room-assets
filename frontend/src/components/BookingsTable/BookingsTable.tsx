import { useEffect, useState } from "react";
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody,
  CircularProgress, Box, IconButton, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Stack, Alert
} from "@mui/material";
import { DeleteOutlined, EditOutlined } from "@mui/icons-material";
import {
  fetchBookings, deleteBooking, updateBooking,
  type BookingDto
} from "@/api/bookingsApi";

function formatLocal(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BookingsTable() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<BookingDto[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const data = await fetchBookings(1);
      setItems(data.items);
    } catch (e) {
      setError((e as Error).message || "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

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
    if (!editUserName || !editStart || !editEnd) {
      setEditError("Заполните все поля");
      return;
    }
    const start = new Date(editStart);
    const end = new Date(editEnd);
    if (start >= end) {
      setEditError("Дата конца должна быть позже начала");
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
      const detail = e?.response?.data?.detail || e?.message || "Ошибка сохранения";
      setEditError(detail);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 3, display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  if (error) return <Box sx={{ p: 3 }}><Typography color="error">Не удалось загрузить данные: {error}</Typography></Box>;

  return (
    <>
      <Paper elevation={0} sx={{ borderRadius: 2, overflowX: "auto", border: "1px solid #eef0f3" }}>
        <Table size="small" sx={{ minWidth: 700 }}>
          <TableHead>
            <TableRow>
              <TableCell width={100}>Аудитория</TableCell>
              <TableCell>Пользователь</TableCell>
              <TableCell>Начало</TableCell>
              <TableCell>Конец</TableCell>
              <TableCell width={100} align="center">Действия</TableCell>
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
                  <IconButton size="small" title="Редактировать" onClick={() => openEdit(b)}>
                    <EditOutlined fontSize="small" />
                  </IconButton>
                  <IconButton size="small" color="error" title="Удалить" onClick={() => handleDelete(b.id)}>
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography color="text.secondary" sx={{ py: 2 }}>Бронирований пока нет</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Редактировать бронирование</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Пользователь"
              value={editUserName}
              onChange={(e) => setEditUserName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Начало"
              type="datetime-local"
              value={editStart}
              onChange={(e) => setEditStart(e.target.value)}
              fullWidth
            />
            <TextField
              label="Конец"
              type="datetime-local"
              value={editEnd}
              onChange={(e) => setEditEnd(e.target.value)}
              fullWidth
            />
            {editError && <Alert severity="error">{editError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? "Сохранение..." : "Сохранить"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}