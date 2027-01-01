import clsx from "clsx";
import type { NavItem } from "./header.types";
import { DEFAULT_NAV } from "./header.config";
import { getInitials } from "./header.utils";
import { useAuth } from "@/context/auth";
import { DomainRounded, NotificationsNoneOutlined } from "@mui/icons-material";
import { AppBar, Toolbar, Typography, Button, IconButton, Avatar, Box } from "@mui/material";
import { useTranslation } from "react-i18next";

export function Header({
  navItems = DEFAULT_NAV,
  activeNavId,
  onNavigate,
  onLogoClick,
  onAuthClick,
  onProfileClick,
}: {
  navItems?: NavItem[];
  activeNavId: string;
  onNavigate: (id: string) => void;
  onLogoClick?: () => void;
  onAuthClick?: () => void;
  onProfileClick?: () => void;
}) {
  const { user } = useAuth();
  const { t } = useTranslation();

  return (
    <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
      <Toolbar sx={{ gap: 1, flexWrap: { xs: "wrap", sm: "nowrap" } }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, cursor: "pointer" }} onClick={onLogoClick}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              display: "grid",
              placeItems: "center",
            }}
          >
            <DomainRounded fontSize="small" />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Room Booking
          </Typography>
        </Box>

        <Box sx={{ display: "flex", gap: 1, ml: 2, flexWrap: "wrap" }}>
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <Button
                key={item.id}
                size="small"
                variant={active ? "contained" : "text"}
                onClick={() => onNavigate(item.id)}
                startIcon={item.icon ? <item.icon /> : undefined}
              >
                {t(`nav.${item.id}`)}
              </Button>
            );
          })}
        </Box>

        <Box sx={{ flex: 1 }} />

        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {user ? (
            <Button size="small" variant="outlined" onClick={onProfileClick}>
              {user.firstName} {user.lastName} ({user.role})
            </Button>
          ) : (
            <Button size="small" variant="outlined" onClick={onAuthClick}>
              {t("auth.login")}
            </Button>
          )}

          <Avatar
            sx={{ width: 32, height: 32, cursor: "pointer", bgcolor: "primary.main" }}
            onClick={user ? onProfileClick : onAuthClick}
            title={user ? `${user.firstName} ${user.lastName}` : "Гость"}
          >
            {user ? getInitials(`${user.firstName} ${user.lastName}`) : "NN"}
          </Avatar>
        </Box>
      </Toolbar>
    </AppBar>
  );
}