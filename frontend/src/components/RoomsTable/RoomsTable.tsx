import { useEffect, useMemo, useState } from "react";
import {
  Paper, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, CircularProgress, Box, IconButton, Stack, Typography,
  TextField, MenuItem, InputAdornment,
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Alert,
  Autocomplete, Divider, useTheme
} from "@mui/material";
import {
  VisibilityOutlined, EditOutlined, DeleteOutlined,
  Groups2Outlined, SearchOutlined, EventAvailableOutlined, AddOutlined
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { fetchRooms, createRoom, updateRoom, deleteRoom, type RoomDto } from "@/api/roomsApi";
import { fetchBookings, type BookingDto } from "@/api/bookingsApi";
import { fetchFavorites } from "@/api/favoritesApi";
import { useAuth } from "@/context/auth";
import { PAIRS, getDefaultSchedule, pairToISO, getPairLabel } from "@/schedule";

interface Props {
  onBook?: (roomId: string) => void;
  refreshKey?: number;
}

const RU_TO_EN: Record<string, string> = {
  "проектор": "projector",
  "микрофон": "microphone",
  "wi-fi": "wifi",
  "wifi": "wifi",
  "компьютеры": "computers",
  "доска": "board",
};

export function RoomsTable({ onBook, refreshKey }: Props) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<RoomDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [occupancyFilter, setOccupancyFilter] = useState<string>("all");
  const [equipmentFilter, setEquipmentFilter] = useState<string[]>([]);
  const initial = getDefaultSchedule();
  const [selectedDate, setSelectedDate] = useState<string>(initial.date);
  const [selectedPair, setSelectedPair] = useState<number>(initial.pair);

  const [viewOpen, setViewOpen] = useState(false);
  const [viewRoom, setViewRoom] = useState<RoomDto | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNameEn, setEditNameEn] = useState("");
  const [editCapacity, setEditCapacity] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<string>("available");
  const [editEquipment, setEditEquipment] = useState("");
  const [editEquipmentEn, setEditEquipmentEn] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [addCode, setAddCode] = useState("");
  const [addName, setAddName] = useState("");
  const [addNameEn, setAddNameEn] = useState("");
  const [addCapacity, setAddCapacity] = useState<number>(0);
  const [addEquipment, setAddEquipment] = useState("");
  const [addEquipmentEn, setAddEquipmentEn] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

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
    if (user?.id) {
      fetchFavorites(user.id).then(setFavorites).catch(() => {});
    }
  }, [refreshKey, user?.id]);

  const allEquipment = useMemo(() => {
    const set = new Set<string>();
    items.forEach((r) => {
      r.equipment.forEach((e) => set.add(e.trim().toLowerCase()));
      (r.equipmentEn ?? []).forEach((e) => set.add(e.trim().toLowerCase()));
    });
    return Array.from(set);
  }, [items]);

  const equipLabel = (tag: string) => {
    const lower = tag.toLowerCase();
    if (i18n.language === "en") {
      const enTag = RU_TO_EN[lower] ?? lower;
      const key = `equip.${enTag}`;
      const translated = t(key);
      return translated === key ? enTag : translated;
    } else {
      const key = `equip.${lower}`;
      const translated = t(key);
      return translated === key ? tag : translated;
    }
  };

  const getRoomBooking = (roomId: string): BookingDto | undefined => {
    const { startTime, endTime } = pairToISO(selectedDate, selectedPair);
    const slotStart = new Date(startTime).getTime();
    const slotEnd = new Date(endTime).getTime();
    return bookings.find((b) => {
      if (b.roomId !== roomId) return false;
      const bStart = new Date(b.startTime).getTime();
      const bEnd = new Date(b.endTime).getTime();
      return bStart < slotEnd && bEnd > slotStart;
    });
  };

  const displayName = (r: RoomDto) => {
    return i18n.language === "en" ? (r.nameEn || r.name) : r.name;
  };

  const displayEquipment = (r: RoomDto): string[] => {
    if (i18n.language === "en") {
      return (r.equipmentEn && r.equipmentEn.length > 0) ? r.equipmentEn : r.equipment;
    }
    return r.equipment;
  };

  const filtered = useMemo(() => {
    const list = items.filter((r) => {
      const matchesSearch =
        search.trim() === "" ||
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.code.toLowerCase().includes(search.toLowerCase());
      const booking = getRoomBooking(r.id);
      const isBusy = !!booking;
      const matchesOccupancy =
        occupancyFilter === "all" ||
        (occupancyFilter === "free" && !isBusy) ||
        (occupancyFilter === "busy" && isBusy);
      const allEq = [...r.equipment, ...(r.equipmentEn ?? [])].map((e) => e.toLowerCase());
      const matchesEquipment =
        equipmentFilter.length === 0 ||
        equipmentFilter.every((eq) => allEq.includes(eq.toLowerCase()));
      return matchesSearch && matchesOccupancy && matchesEquipment;
    });
    return [...list].sort((a, b) => {
      const aFav = favorites.includes(a.id) ? 0 : 1;
      const bFav = favorites.includes(b.id) ? 0 : 1;
      return aFav - bFav;
    });
  }, [items, bookings, search, occupancyFilter, equipmentFilter, selectedDate, selectedPair, favorites]);

  const roomBookings = (roomId: string) => {
    return bookings
      .filter((b) => b.roomId === roomId)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  };

  const openView = (r: RoomDto) => {
    setViewRoom(r);
    setViewOpen(true);
  };

  const openEdit = (r: RoomDto) => {
    setEditId(r.id);
    setEditName(r.name);
    setEditNameEn(r.nameEn ?? "");
    setEditCapacity(r.capacity);
    setEditStatus(r.status);
    setEditEquipment(r.equipment.join(", "));
    setEditEquipmentEn((r.equipmentEn ?? []).join(", "));
    setEditError(null);
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editId) return;
    setEditError(null);
    if (!editName || editCapacity <= 0) {
      setEditError(t("rooms.capacity"));
      return;
    }
    try {
      setSaving(true);
      const updated = await updateRoom(editId, {
        name: editName,
        nameEn: editNameEn || undefined,
        capacity: editCapacity,
        status: editStatus,
        equipment: editEquipment.split(",").map((s) => s.trim()).filter(Boolean),
        equipmentEn: editEquipmentEn.split(",").map((s) => s.trim()).filter(Boolean),
      });
      setItems((prev) => prev.map((r) => (r.id === editId ? { ...r, ...updated } : r)));
      setEditOpen(false);
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 400) setEditError(t("errors.validation"));
      else setEditError(t("errors.generic"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("rooms.deleteConfirm"))) return;
    try {
      await deleteRoom(id);
      setItems((prev) => prev.filter((r) => r.id !== id));
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Ошибка удаления");
    }
  };

  const handleAdd = async () => {
    setAddError(null);
    if (!addCode || !addName || addCapacity <= 0) {
      setAddError(t("rooms.capacity"));
      return;
    }
    try {
      setAdding(true);
      const created = await createRoom({
        code: addCode,
        name: addName,
        nameEn: addNameEn || undefined,
        capacity: addCapacity,
        equipment: addEquipment.split(",").map((s) => s.trim()).filter(Boolean),
        equipmentEn: addEquipmentEn.split(",").map((s) => s.trim()).filter(Boolean),
        status: "available",
      });
      setItems((prev) => [...prev, created]);
      setAddOpen(false);
      setAddCode("");
      setAddName("");
      setAddNameEn("");
      setAddCapacity(0);
      setAddEquipment("");
      setAddEquipmentEn("");
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 400) setAddError(t("errors.validation"));
      else setAddError(t("errors.generic"));
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <Box sx={{ p: 3, display: "grid", placeItems: "center" }}><CircularProgress /></Box>;
  if (error) return <Box sx={{ p: 3 }}><Typography color="error">Не удалось загрузить данные: {error}</Typography></Box>;

  return (
    <>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ mb: 2, alignItems: { xs: "stretch", sm: "center" }, flexWrap: "wrap", width: "100%" }}
      >
        <TextField
          size="small"
          placeholder={t("rooms.search")}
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
          sx={{ flex: 1, minWidth: 0 }}
        />
        <TextField
          select
          size="small"
          label={t("rooms.occupancy")}
          value={occupancyFilter}
          onChange={(e) => setOccupancyFilter(e.target.value)}
          sx={{ minWidth: { xs: "100%", sm: 180 } }}
        >
          <MenuItem value="all">{t("rooms.all")}</MenuItem>
          <MenuItem value="free">{t("rooms.free")}</MenuItem>
          <MenuItem value="busy">{t("rooms.busy")}</MenuItem>
        </TextField>
        <Autocomplete
          multiple
          size="small"
          options={allEquipment}
          getOptionLabel={(o) => equipLabel(o)}
          value={equipmentFilter}
          onChange={(_, v) => setEquipmentFilter(v)}
          renderInput={(params) => <TextField {...params} label={t("rooms.equipment")} />}
          sx={{ minWidth: { xs: "100%", sm: 220 } }}
        />
        <TextField
          size="small"
          label={t("rooms.date")}
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{
            minWidth: { xs: "100%", sm: 180 },
            '& input[type="date"]::-webkit-calendar-picker-indicator': {
              filter: theme.palette.mode === "dark" ? "brightness(0) invert(1)" : "brightness(0)",
            },
          }}
        />
        <TextField
          select
          size="small"
          label={t("rooms.time")}
          value={selectedPair}
          onChange={(e) => setSelectedPair(Number(e.target.value))}
          sx={{ minWidth: { xs: "100%", sm: 160 } }}
        >
          {PAIRS.map((p) => (
            <MenuItem key={p.number} value={p.number}>
              {p.number}. {p.start}–{p.end}
            </MenuItem>
          ))}
        </TextField>
        {isAdmin && (
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={() => setAddOpen(true)}
            sx={{ width: { xs: "100%", sm: "auto" } }}
          >
            {t("rooms.add")}
          </Button>
        )}
      </Stack>

      <Paper elevation={0} sx={{ borderRadius: 2, overflowX: "auto", border: "1px solid #eef0f3" }}>
        <Table size="small" sx={{ minWidth: 700 }}>
          <TableHead>
            <TableRow>
              <TableCell width={100}>{t("rooms.number")}</TableCell>
              <TableCell>{t("rooms.name")}</TableCell>
              <TableCell width={140} align="right">{t("rooms.capacity")}</TableCell>
              <TableCell>{t("rooms.equipment")}</TableCell>
              <TableCell width={160}>{t("rooms.occupancy")}</TableCell>
              <TableCell width={140} align="center">{t("rooms.actions")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((r) => {
              const booking = getRoomBooking(r.id);
              const eq = displayEquipment(r);
              return (
                <TableRow key={r.id} hover>
                  <TableCell sx={{ color: "text.secondary" }}>{r.code}</TableCell>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{displayName(r)}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", alignItems: "center" }}>
                      <Groups2Outlined fontSize="small" />
                      <span>{r.capacity}</span>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                      {eq.map((k) => <Chip key={k} label={equipLabel(k)} size="small" variant="outlined" />)}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {booking ? (
                      <Chip
                        label={`${t("rooms.busy")}: ${booking.user?.lastName ?? booking.user?.login ?? "—"}`}
                        size="small"
                        color="error"
                      />
                    ) : (
                      <Chip label={t("rooms.free")} size="small" color="success" variant="outlined" />
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" title={t("rooms.view")} onClick={() => openView(r)}>
                      <VisibilityOutlined fontSize="small" />
                    </IconButton>
                    {isAdmin && (
                      <>
                        <IconButton size="small" title={t("rooms.edit")} onClick={() => openEdit(r)}>
                          <EditOutlined fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" title={t("rooms.delete")} onClick={() => handleDelete(r.id)}>
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </>
                    )}
                    {onBook && !booking && (
                      <IconButton size="small" color="primary" title={t("rooms.book")} onClick={() => onBook(r.id)}>
                        <EventAvailableOutlined fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography color="text.secondary" sx={{ py: 2 }}>{t("rooms.nothingFound")}</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      {/* Модалка просмотра */}
      <Dialog open={viewOpen} onClose={() => setViewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("rooms.viewTitle")} {viewRoom?.code} — {viewRoom && displayName(viewRoom)}</DialogTitle>
        <DialogContent>
          {viewRoom && (
            <Stack spacing={1.5} sx={{ mt: 1 }}>
              <Typography><b>{t("rooms.capacity")}:</b> {viewRoom.capacity}</Typography>
              <Typography>
                <b>{t("rooms.equipment")}:</b>{" "}
                {displayEquipment(viewRoom).map((e) => equipLabel(e)).join(", ") || "—"}
              </Typography>
              <Divider />
              <Typography>
                <b>{t("rooms.occupancyOn")} {selectedDate}, {t("rooms.time")} {selectedPair}:</b>{" "}
                {getRoomBooking(viewRoom.id) ? (
                  <Chip
                    label={`${t("rooms.busy")}: ${getRoomBooking(viewRoom.id)?.user?.lastName ?? "—"}`}
                    size="small"
                    color="error"
                  />
                ) : (
                  <Chip label={t("rooms.free")} size="small" color="success" variant="outlined" />
                )}
              </Typography>
              <Divider />
              <Typography variant="subtitle2">
                {t("rooms.bookingsCount")} ({roomBookings(viewRoom.id).length}):
              </Typography>
              {roomBookings(viewRoom.id).length === 0 && (
                <Typography color="text.secondary">{t("rooms.noBookings")}</Typography>
              )}
              {roomBookings(viewRoom.id).map((b) => (
                <Typography key={b.id} variant="body2">
                  {b.startTime.slice(0, 10)} — {getPairLabel(b.startTime)} — {b.user ? `${b.user.lastName} ${b.user.firstName}` : "—"}
                </Typography>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewOpen(false)}>{t("auth.cancel")}</Button>
        </DialogActions>
      </Dialog>

      {/* Модалка редактирования */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("rooms.edit")}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label={t("rooms.name")} value={editName} onChange={(e) => setEditName(e.target.value)} fullWidth />
            <TextField label={t("rooms.nameEn")} value={editNameEn} onChange={(e) => setEditNameEn(e.target.value)} fullWidth />
            <TextField
              label={t("rooms.capacity")}
              type="number"
              value={editCapacity}
              onChange={(e) => setEditCapacity(Number(e.target.value))}
              fullWidth
            />
            <TextField
              label={t("rooms.equipmentRu")}
              value={editEquipment}
              onChange={(e) => setEditEquipment(e.target.value)}
              helperText={t("rooms.equipmentHint")}
              fullWidth
            />
            <TextField
              label={t("rooms.equipmentEn")}
              value={editEquipmentEn}
              onChange={(e) => setEditEquipmentEn(e.target.value)}
              fullWidth
            />
            <TextField
              select
              label={t("rooms.occupancy")}
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              fullWidth
            >
              <MenuItem value="available">{t("rooms.free")}</MenuItem>
              <MenuItem value="booked">{t("rooms.busy")}</MenuItem>
              <MenuItem value="maintenance">{t("rooms.busy")}</MenuItem>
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

      {/* Модалка добавления */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{t("rooms.add")}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label={t("rooms.number")} value={addCode} onChange={(e) => setAddCode(e.target.value)} fullWidth />
            <TextField label={t("rooms.name")} value={addName} onChange={(e) => setAddName(e.target.value)} fullWidth />
            <TextField label={t("rooms.nameEn")} value={addNameEn} onChange={(e) => setAddNameEn(e.target.value)} fullWidth />
            <TextField
              label={t("rooms.capacity")}
              type="number"
              value={addCapacity}
              onChange={(e) => setAddCapacity(Number(e.target.value))}
              fullWidth
            />
            <TextField
              label={t("rooms.equipmentRu")}
              value={addEquipment}
              onChange={(e) => setAddEquipment(e.target.value)}
              helperText={t("rooms.equipmentHint")}
              fullWidth
            />
            <TextField
              label={t("rooms.equipmentEn")}
              value={addEquipmentEn}
              onChange={(e) => setAddEquipmentEn(e.target.value)}
              fullWidth
            />
            {addError && <Alert severity="error">{addError}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>{t("auth.cancel")}</Button>
          <Button onClick={handleAdd} variant="contained" disabled={adding}>
            {adding ? t("bookings.creating") : t("bookings.create")}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}