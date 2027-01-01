import { useEffect, useState } from "react";
import { Box, TextField, Button, Stack, Typography, Alert, MenuItem, Autocomplete } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/auth";
import i18n from "@/i18n";
import { fetchRooms, type RoomDto } from "@/api/roomsApi";
import { fetchFavorites, addFavorite, removeFavorite } from "@/api/favoritesApi";

export function Settings() {
  const { t, i18n: i18nHook } = useTranslation();
  const { user, saveProfile, signOut } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [rooms, setRooms] = useState<RoomDto[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setOccupation(user.occupation ?? "");
      fetchRooms(1).then((d) => setRooms(d.items)).catch(() => {});
      fetchFavorites(user.id).then(setFavorites).catch(() => {});
    }
  }, [user]);

  if (!user) return <Typography>{t("settings.login")}</Typography>;

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    if (!firstName || !lastName) {
      setError(t("errors.validation"));
      return;
    }
    try {
      setSaving(true);
      await saveProfile({ firstName, lastName, occupation });
      setSuccess(t("settings.saved"));
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleLanguageChange = async (locale: string) => {
    i18n.changeLanguage(locale);
    try {
      await saveProfile({ locale });
    } catch {
      // ignore
    }
  };

  const handleThemeChange = async (theme: string) => {
    try {
      await saveProfile({ theme });
    } catch {
      // ignore
    }
  };

  const handleFavoritesChange = async (_: any, value: RoomDto[]) => {
    const newIds = value.map((r) => r.id);
    const toAdd = newIds.filter((id) => !favorites.includes(id));
    const toRemove = favorites.filter((id) => !newIds.includes(id));
    setFavorites(newIds);
    try {
      for (const id of toAdd) await addFavorite(user.id, id);
      for (const id of toRemove) await removeFavorite(user.id, id);
    } catch {
      // ignore
    }
  };

  return (
    <Box sx={{ maxWidth: 500, px: { xs: 1, sm: 0 } }}>
      <Typography variant="h5" sx={{ mb: 2 }}>{t("settings.title")}</Typography>
      <Stack spacing={2}>
        <TextField label={t("settings.login")} value={user.login} disabled fullWidth />
        <TextField label={t("settings.role")} value={user.role} disabled fullWidth />
        <TextField label={t("settings.lastName")} value={lastName} onChange={(e) => setLastName(e.target.value)} fullWidth />
        <TextField label={t("settings.firstName")} value={firstName} onChange={(e) => setFirstName(e.target.value)} fullWidth />

        <TextField
          select
          label={t("settings.occupation")}
          value={occupation}
          onChange={(e) => setOccupation(e.target.value)}
          fullWidth
        >
          <MenuItem value="student">{t("auth.student")}</MenuItem>
          <MenuItem value="teacher">{t("auth.teacher")}</MenuItem>
        </TextField>

        <TextField
          select
          label={t("settings.language")}
          value={user.locale ?? "ru"}
          onChange={(e) => handleLanguageChange(e.target.value)}
          fullWidth
        >
          <MenuItem value="ru">Русский</MenuItem>
          <MenuItem value="en">English</MenuItem>
        </TextField>

        <TextField
          select
          label={t("settings.theme")}
          value={user.theme ?? "light"}
          onChange={(e) => handleThemeChange(e.target.value)}
          fullWidth
        >
          <MenuItem value="light">{t("settings.themeLight")}</MenuItem>
          <MenuItem value="dark">{t("settings.themeDark")}</MenuItem>
        </TextField>

        <Autocomplete
          multiple
          options={rooms}
          getOptionLabel={(r) => `${r.code} — ${i18nHook.language === "en" ? (r.nameEn || r.name) : r.name}`}
          value={rooms.filter((r) => favorites.includes(r.id))}
          onChange={handleFavoritesChange}
          renderInput={(params) => <TextField {...params} label={t("settings.favorites")} />}
        />

        {error && <Alert severity="error">{error}</Alert>}
        {success && <Alert severity="success">{success}</Alert>}

        <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? t("settings.saving") : t("settings.save")}
          </Button>
          <Button variant="outlined" color="error" onClick={signOut}>
            {t("settings.logout")}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}