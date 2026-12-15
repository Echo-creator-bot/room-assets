import { useState } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Stack, Alert, Tabs, Tab
} from "@mui/material";
import { useAuth } from "@/context/auth";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: Props) {
  const { signIn, signUp } = useAuth();
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [occupation, setOccupation] = useState("");

  const reset = () => {
    setError(null);
    setLogin("");
    setPassword("");
    setFirstName("");
    setLastName("");
    setOccupation("");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleLogin = async () => {
    setError(null);
    if (!login || !password) {
      setError("Введите логин и пароль");
      return;
    }
    try {
      setLoading(true);
      await signIn(login, password);
      reset();
      onClose();
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Неверный логин или пароль");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError(null);
    if (!login || !password || !firstName || !lastName) {
      setError("Заполните все обязательные поля");
      return;
    }
    try {
      setLoading(true);
      await signUp({ login, password, firstName, lastName, occupation: occupation || undefined });
      reset();
      onClose();
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Ошибка регистрации");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>Вход в систему</DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(null); }} sx={{ mb: 2 }}>
          <Tab label="Вход" />
          <Tab label="Регистрация" />
        </Tabs>

        <Stack spacing={2}>
          <TextField label="Логин" value={login} onChange={(e) => setLogin(e.target.value)} fullWidth />
          <TextField label="Пароль" type="password" value={password} onChange={(e) => setPassword(e.target.value)} fullWidth />

          {tab === 1 && (
            <>
              <TextField label="Фамилия" value={lastName} onChange={(e) => setLastName(e.target.value)} fullWidth />
              <TextField label="Имя" value={firstName} onChange={(e) => setFirstName(e.target.value)} fullWidth />
              <TextField label="Кто вы (студент/преподаватель)" value={occupation} onChange={(e) => setOccupation(e.target.value)} fullWidth />
            </>
          )}

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Отмена</Button>
        {tab === 0 ? (
          <Button onClick={handleLogin} variant="contained" disabled={loading}>Войти</Button>
        ) : (
          <Button onClick={handleRegister} variant="contained" disabled={loading}>Зарегистрироваться</Button>
        )}
      </DialogActions>
    </Dialog>
  );
}