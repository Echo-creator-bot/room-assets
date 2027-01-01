import type { NavItem } from "./header.types";
import { DEFAULT_NAV } from "./header.config";
import { getInitials } from "./header.utils";
import { useAuth } from "@/context/auth";
import { DomainRounded } from "@mui/icons-material";
import { AppBar, Toolbar, Typography, Button, Avatar, Box } from "@mui/material";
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
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        background: (theme) =>
          theme.palette.mode === "dark"
            ? "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)"
            : "linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)",
        color: "text.primary",
        borderBottom: 1,
        borderColor: "divider",
        boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
      }}
    >
      <Toolbar
        sx={{
          gap: 1,
          flexWrap: { xs: "wrap", sm: "nowrap" },
          minHeight: 64,
          px: { xs: 1.5, sm: 3 },
        }}
      >
        {/* Логотип */}
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 1.2, cursor: "pointer", mr: 2 }}
          onClick={onLogoClick}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2.5,
              background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              boxShadow: "0 4px 10px rgba(59,130,246,0.35)",
            }}
          >
            <DomainRounded fontSize="small" />
          </Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 800,
              letterSpacing: -0.5,
              background: (theme) =>
                theme.palette.mode === "dark"
                  ? "linear-gradient(90deg, #e2e8f0, #94a3b8)"
                  : "linear-gradient(90deg, #0f172a, #334155)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Room Booking
          </Typography>
        </Box>

        {/* Навигация */}
        <Box sx={{ display: "flex", gap: 0.5, ml: 1, flexWrap: "wrap" }}>
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <Button
                key={item.id}
                size="small"
                variant={active ? "contained" : "text"}
                onClick={() => onNavigate(item.id)}
                startIcon={item.icon ? <item.icon /> : undefined}
                sx={{
                  borderRadius: 999,
                  px: 2,
                  py: 0.75,
                  textTransform: "none",
                  fontWeight: 600,
                  color: active ? "#fff" : "text.secondary",
                  background: active
                    ? "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)"
                    : "transparent",
                  boxShadow: active ? "0 4px 10px rgba(59,130,246,0.3)" : "none",
                  "&:hover": {
                    background: active
                      ? "linear-gradient(135deg, #2563eb 0%, #1e40af 100%)"
                      : "action.hover",
                  },
                }}
              >
                {t(`nav.${item.id}`)}
              </Button>
            );
          })}
        </Box>

        <Box sx={{ flex: 1 }} />

        {/* Правая зона */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {user ? (
            <Button
              size="small"
              variant="outlined"
              onClick={onProfileClick}
              sx={{
                borderRadius: 999,
                textTransform: "none",
                fontWeight: 600,
                px: 2,
              }}
            >
              {user.firstName} {user.lastName} ({user.role})
            </Button>
          ) : (
            <Button
              size="small"
              variant="outlined"
              onClick={onAuthClick}
              sx={{
                borderRadius: 999,
                textTransform: "none",
                fontWeight: 600,
                px: 2,
              }}
            >
              {t("auth.login")}
            </Button>
          )}

          <Avatar
            sx={{
              width: 36,
              height: 36,
              cursor: "pointer",
              background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
              fontWeight: 700,
              fontSize: 14,
              boxShadow: "0 4px 10px rgba(59,130,246,0.3)",
            }}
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