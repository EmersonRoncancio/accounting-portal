"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { Icon } from "@/features/ui/icons";

export const FINANCE_NAV_ITEMS = [
  { href: "/resumen", label: "Resumen", icon: "overview", minTargetSize: 44 },
  {
    href: "/planificacion",
    label: "Planificar",
    icon: "plan",
    minTargetSize: 44,
  },
  { href: "/deudas", label: "Deudas", icon: "debt", minTargetSize: 44 },
  {
    href: "/compras",
    label: "Compras",
    icon: "purchase",
    minTargetSize: 44,
  },
  { href: "/asesor", label: "IA", icon: "sparkle", minTargetSize: 44 },
  {
    href: "/historial",
    label: "Historial",
    icon: "history",
    minTargetSize: 44,
  },
] as const;

export function getFinanceNavItemState(href: string, pathname: string) {
  const isActive = href === pathname;
  return {
    ariaCurrent: isActive ? ("page" as const) : undefined,
    isActive,
    stateLabel: isActive ? "Sección actual" : undefined,
  };
}

export function FinanceNav({ variant }: { variant: "desktop" | "mobile" }) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      queueMicrotask(() => document.getElementById("contenido")?.focus());
    }
  }, [pathname]);

  const isDesktop = variant === "desktop";
  return (
    <nav
      aria-label="Secciones financieras"
      className={
        isDesktop
          ? "mt-12 space-y-1"
          : "mt-3 flex w-full min-w-0 max-w-full gap-2 overflow-x-auto pb-1"
      }
    >
      {FINANCE_NAV_ITEMS.map((item) => {
        const state = getFinanceNavItemState(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={state.ariaCurrent}
            className={
              isDesktop
                ? `flex min-h-11 items-center gap-3 rounded-xl border-l-2 px-3 text-sm font-medium transition ${
                    state.isActive
                      ? "border-[var(--primary)] bg-[var(--surface-muted)] font-semibold text-[var(--foreground)]"
                      : "border-transparent text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  }`
                : `flex min-h-11 min-w-11 shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition ${
                    state.isActive
                      ? "border-[var(--primary)] bg-[var(--surface-muted)] text-[var(--foreground)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  }`
            }
          >
            {isDesktop ? <Icon name={item.icon} /> : null}
            <span>{item.label}</span>
            {state.stateLabel ? (
              <span className="sr-only">, {state.stateLabel}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
