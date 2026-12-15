import { useEffect, useState } from "react";
import { Box, TextField, Button, Stack, Typography, Alert } from "@mui/material";
import { useAuth } from "@/context/auth";

export function Settings() {
  const { user, saveProfile, signOut } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [occupation, setOccupation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName);
      setLastName(user.lastName);
      setOccupation(user.occupation ?? "");
    }
  }, [user]);

  if (!user) return <Typography>Вы не авторизованы</Typography>;

  const handleSave = async () => {
    setError(null);
    setSuccess(null);
    if (!firstName || !lastName) {
      setError("Имя и фамилия обязательны");
      return;
    }
    try {
      setSaving(true);
      await saveProfile({ firstName, lastName, occupation });
      setSuccess("Профиль сохранён");
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 500 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>Настройки профиля</Typography>
      <Stack spacing={2}>
        <TextField label="Логин" value={user.login} disabled fullWidth />
        <TextField label="Роль" value={user.role} disabled fullWidth />
        <TextField label="Фамилия" value={lastName} onChange={(e) => setLastName(e.target.value)} fullWidth />
        <TextField label="Имя" value={firstName} onChange={(e) => setFirstName(e.target.value)} fullWidth />
        <TextField label="Кто вы (студент/преподаватель)" value={occupation} onChange={(e) => setOccupation(e.target.value)} fullWidth />

        {error && <Alert severity="error">{error}</Alert>}
        {success && <Alert severity="success">{success}</Alert>}

        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? "Сохранение..." : "Сохранить"}
          </Button>
          <Button variant="outlined" color="error" onClick={signOut}>
            Выйти
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}