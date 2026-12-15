import clsx from "clsx";
import s from "./Header.module.css";
import type { NavItem } from "./header.types";
import { DEFAULT_NAV } from "./header.config";
import { getInitials } from "./header.utils";
import { useAuth } from "@/context/auth";
import { DomainRounded } from "@mui/icons-material";
import { Button } from "@mui/material";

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

  return (
    <header className={s.header}>
      <div className={s.row}>
        <div className={s.brand} onClick={onLogoClick} style={{ cursor: "pointer" }}>
          <div className={s.logoBox} aria-hidden>
            <DomainRounded className={s.logoIc} />
          </div>
          <div className={s.app}>Room Booking</div>
        </div>

        <nav className={s.nav} aria-label="Основная навигация">
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                className={clsx(s.tab, active && s.tabActive)}
                onClick={() => onNavigate(item.id)}
                aria-current={active ? "page" : undefined}
                title={item.label}
              >
                {item.icon && <item.icon className={s.tabIc} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={s.spacer} />

        <div className={s.right}>
          {user ? (
            <Button size="small" variant="outlined" onClick={onProfileClick}>
              {user.firstName} {user.lastName} ({user.role})
            </Button>
          ) : (
            <Button size="small" variant="outlined" onClick={onAuthClick}>
              Войти
            </Button>
          )}

          <div
            className={s.avatar}
            title={user ? `${user.firstName} ${user.lastName}` : "Гость"}
            onClick={user ? onProfileClick : onAuthClick}
            style={{ cursor: "pointer" }}
          >
            {user ? (
              <span>{getInitials(`${user.firstName} ${user.lastName}`)}</span>
            ) : (
              <span>NN</span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}