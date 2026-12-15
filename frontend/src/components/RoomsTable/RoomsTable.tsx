import { useEffect, useMemo, useState } from "react";
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, CircularProgress, Box, IconButton, Stack, Typography,
  TextField, MenuItem, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert
} from "@mui/material";
import {
  VisibilityOutlined, EditOutlined, DeleteOutlined,
  Groups2Outlined, SearchOutlined, EventAvailableOutlined
} from "@mui/icons-material";
import { fetchRooms, updateRoom, deleteRoom, type RoomDto } from "@/api/roomsApi";
import { fetchBookings, type BookingDto } from "@/api/bookingsApi";
import { useAuth } from "@/context/auth";

const STATUS_LABEL: Record<RoomDto["status"], string> = {
  available: "Доступна",
  booked: "Забронирована",
  maintenance: "На обслуживании",
};
const STATUS_COLOR: Record<RoomDto["status"], "success" | "warning" | "default"> = {
  available: "success",
  booked: "warning",
  maintenance: "default",
};
const EQUIP_LABEL: Record<string, string> = {
  projector: "Проектор", microphone: "Микрофон", wifi: "Wi-Fi",
  computers: "Компьютеры", board: "Доска",
};

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isSameDay(iso: string, dateStr: string) {
  return iso.slice(0, 10) === dateStr;
}

interface Props {
  onBook?: (roomId: string) => void;
}

export function RoomsTable({ onBook }: Props) {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<RoomDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedDate, setSelectedDate] = useState<string>(todayISO());

  const [viewOpen, setViewOpen] = useState(false);
  const [viewRoom, setViewRoom] = useState<RoomDto | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCapacity, setEditCapacity] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<string>("available");
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [roomsData, bookingsData] = await Promise.all([fetchRooms(1), fetchBookings(1)]);
      setItems(roomsData.items);
      setBookings(bookingsData.items);
    } catch (e) {
      setError((e as Error).message || "Ошибка загрузки");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      const matchesSearch =
        search.trim() === "" ||
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.code.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [items, search, statusFilter]);

  const getRoomBookingOnDate = (roomId: string): BookingDto | undefined => {
    return bookings.find((b) => b.roomId === roomId && isSameDay(b.startTime, selectedDate));
  };

  const openView = (r: RoomDto) => {
    setViewRoom(r);
    setViewOpen(true);
  };

  const openEdit = (r: RoomDto) => {
    setEditId(r.id);
    setEditName(r.name);
    setEditCapacity(r.capacity);
    setEditStatus(r.status);
    setEditError(null);
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editId) return;
    setEditError(null);
    if (!editName || editCapacity <= 0) {
      setEditError("Название и вместимость обязательны");
      return;
    }
    try {
      setSaving(true);
      const updated = await updateRoom(editId, {
        name: editName,
        capacity: editCapacity,
        status: editStatus,
      });
      setItems((prev) => prev.map((r) => (r.id === editId ? { ...r, ...updated } : r)));
      setEditOpen(false);
    } catch (e: any) {
      const detail = e?.response?.data?.detail || e?.message || "Ошибка сохранения";
      setEditError(detail);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить аудиторию? Все её брони также будут удалены.")) return;
    try {
      await deleteRoom(id);
      setItems((prev) => prev.filter((r) => r.id !== id));
    } catch (e: any) {
      alert(e?.response?.data?.detail || e?.message || "Ошибка удаления");
    }
  };

  if (loading) return <Box sx={{ p: 3, display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  if (error) return <Box sx={{ p: 3 }}><Typography color="error">Не удалось загрузить данные: {error}</Typography></Box>;

  return (
    <>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2, alignItems: "center" }}>
        <TextField
          size="small"
          placeholder="Поиск по названию или номеру..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
          sx={{ flex: 1 }}
        />
        <TextField
          select
          size="small"
          label="Статус"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="all">Все</MenuItem>
          <MenuItem value="available">Доступна</MenuItem>
          <MenuItem value="booked">Забронирована</MenuItem>
          <MenuItem value="maintenance">На обслуживании</MenuItem>
        </TextField>
        <TextField
          size="small"
          label="Дата"
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          sx={{ minWidth: 180 }}
        />
      </Stack>

      <Paper elevation={0} sx={{ borderRadius: 2, overflow: "hidden", border: "1px solid #eef0f3" }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={100}>Номер</TableCell>
              <TableCell>Название</TableCell>
              <TableCell width={140} align="right">Вместимость</TableCell>
              <TableCell>Оборудование</TableCell>
              <TableCell width={150}>Статус</TableCell>
              <TableCell width={180}>Занятость</TableCell>
              <TableCell width={140} align="center">Действия</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((r) => {
              const booking = getRoomBookingOnDate(r.id);
              return (
                <TableRow key={r.id} hover>
                  <TableCell sx={{ color: "text.secondary" }}>{r.code}</TableCell>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{r.name}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                      <Groups2Outlined fontSize="small" />
                      <span>{r.capacity}</span>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                      {r.equipment.map((k) => <Chip key={k} label={EQUIP_LABEL[k] ?? k} size="small" variant="outlined" />)}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={STATUS_LABEL[r.status]}
                      size="small"
                      color={STATUS_COLOR[r.status]}
                      variant={r.status === "maintenance" ? "outlined" : "filled"}
                    />
                  </TableCell>
                  <TableCell>
                    {booking ? (
                      <Chip
                        label={`Занята: ${booking.user?.lastName ?? booking.user?.login ?? "—"}`}
                        size="small"
                        color="error"
                      />
                    ) : (
                      <Chip label="Свободна" size="small" color="success" variant="outlined" />
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" title="Просмотр" onClick={() => openView(r)}>
                      <VisibilityOutlined fontSize="small" />
                    </IconButton>
                    {isAdmin && (
                      <>
                        <IconButton size="small" title="Редактировать" onClick={() => openEdit(r)}>
                          <EditOutlined fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" title="Удалить" onClick={() => handleDelete(r.id)}>
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </>
                    )}
                    {onBook && !booking && (
                      <IconButton size="small" color="primary" title="Забронировать" onClick={() => onBook(r.id)}>
                        <EventAvailableOutlined fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography color="text.secondary" sx={{ py: 2 }}>Ничего не найдено</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      {/* Модалка просмотра */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Аудитория {viewRoom?.code}</DialogTitle>
        <DialogContent>
          {viewRoom && (
            <Stack spacing={1} sx={{ mt: 1 }}>
              <Typography><b>Название:</b> {viewRoom.name}</Typography>
              <Typography><b>Вместимость:</b> {viewRoom.capacity}</Typography>
              <Typography><b>Статус:</b> {STATUS_LABEL[viewRoom.status]}</Typography>
              <Typography><b>Оборудование:</b> {viewRoom.equipment.map((e) => EQUIP_LABEL[e] ?? e).join(", ") || "—"}</Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewOpen(false)}>Закрыть</Button>
        </DialogActions>
      </Dialog>

      {/* Модалка редактирования */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Редактировать аудиторию</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Название" value={editName} onChange={(e) => setEditName(e.target.value)} fullWidth />
            <TextField
              label="Вместимость"
              type="number"
              value={editCapacity}
              onChange={(e) => setEditCapacity(Number(e.target.value))}
              fullWidth
            />
            <TextField
              select
              label="Статус"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              fullWidth
            >
              <MenuItem value="available">Доступна</MenuItem>
              <MenuItem value="booked">Забронирована</MenuItem>
              <MenuItem value="maintenance">На обслуживании</MenuItem>
            </TextField>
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