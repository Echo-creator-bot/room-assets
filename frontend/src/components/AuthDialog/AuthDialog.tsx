import { useState } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, Stack, Alert, Tabs, Tab
} from "@mui/material";
import { useAuth } from "@/context/auth";
import { useTranslation } from "react-i18next";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { signIn, signUp } = useAuth();
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [login, setLogin] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [occupation, setOccupation] = useState("");

  const reset = () => {
    setError(null);
    setSuccess(null);
    setLogin("");
    setEmail("");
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
    setSuccess(null);
    if (!login || !password) {
      setError(t("errors.validation"));
      return;
    }
    try {
      setLoading(true);
      await signIn(login, password);
      reset();
      onClose();
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401) setError(t("errors.unauthorized"));
      else if (status === 403) setError(t("errors.emailNotVerified"));
      else setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError(null);
    setSuccess(null);
    if (!login || !email || !password || !firstName || !lastName) {
      setError(t("errors.validation"));
      return;
    }
    try {
      setLoading(true);
      await signUp({ login, email, password, firstName, lastName, occupation: occupation || undefined });
      reset();
      setSuccess(t("auth.checkEmail"));
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 409) setError(t("errors.conflict"));
      else if (status === 400) setError(t("errors.validation"));
      else setError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>{t("auth.loginTitle")}</DialogTitle>
      <DialogContent>
        <Tabs value={tab} onChange={(_, v) => { setTab(v); setError(null); setSuccess(null); }} sx={{ mb: 2 }}>
          <Tab label={t("auth.loginBtn")} />
          <Tab label={t("auth.register")} />
        </Tabs>

        <Stack spacing={2}>
          <TextField label={t("auth.loginField")} value={login} onChange={(e) => setLogin(e.target.value)} fullWidth />
          <TextField label={t("auth.passwordField")} type="password" value={password} onChange={(e) => setPassword(e.target.value)} fullWidth />

          {tab === 1 && (
            <>
              <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth />
              <TextField label={t("auth.lastName")} value={lastName} onChange={(e) => setLastName(e.target.value)} fullWidth />
              <TextField label={t("auth.firstName")} value={firstName} onChange={(e) => setFirstName(e.target.value)} fullWidth />
              <TextField label={t("auth.occupation")} value={occupation} onChange={(e) => setOccupation(e.target.value)} fullWidth />
            </>
          )}

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>{t("auth.cancel")}</Button>
        {tab === 0 ? (
          <Button onClick={handleLogin} variant="contained" disabled={loading}>{t("auth.loginBtn")}</Button>
        ) : (
          <Button onClick={handleRegister} variant="contained" disabled={loading}>{t("auth.registerBtn")}</Button>
        )}
      </DialogActions>
    </Dialog>
  );
}