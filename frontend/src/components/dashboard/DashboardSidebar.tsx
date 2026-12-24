"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { House, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

export function useSidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeDrawer = () => setMobileOpen(false);
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

  return { mobileOpen, setMobileOpen, desktopOpen, setDesktopOpen };
}

export type SidebarState = ReturnType<typeof useSidebar>;

export function SidebarToggle({ sidebar }: { sidebar: SidebarState }) {
  const { mobileOpen, setMobileOpen, desktopOpen, setDesktopOpen } = sidebar;
  const label = desktopOpen ? "Tutup sidebar" : "Buka sidebar";
  return (
    <>
      <button
        type="button"
        aria-label="Buka menu navigasi"
        aria-expanded={mobileOpen}
        aria-haspopup="dialog"
        onClick={() => setMobileOpen(true)}
        className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-muted lg:hidden"
      >
        <Menu size={21} />
      </button>
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-expanded={desktopOpen}
        onClick={() => setDesktopOpen(!desktopOpen)}
        className="hidden size-10 shrink-0 cursor-pointer place-items-center rounded-xl hover:bg-muted lg:grid"
      >
        {desktopOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
      </button>
    </>
  );
}

interface SidebarProps {
  sidebar: SidebarState;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function DashboardSidebar({ sidebar, title, subtitle, children }: SidebarProps) {
  const [compact, setCompact] = useState(true);
  const label = compact ? "Perluas menu" : "Ringkas menu";
  const content = (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b px-4 group-data-[compact=true]:justify-center">
        <Link href="/" className="flex items-center gap-2.5" aria-label={title + " - Beranda"}>
          <Image src="/logo.png" alt="" width={32} height={32} />
          <div className="group-data-[compact=true]:hidden">
            <span className="block text-base font-bold">{title}</span>
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-primary">{subtitle}</span>
          </div>
        </Link>
        <button type="button" onClick={() => sidebar.setMobileOpen(false)} className="grid size-11 place-items-center rounded-xl hover:bg-muted lg:hidden" aria-label="Tutup menu navigasi">
          <X size={20} />
        </button>
      </div>
      <nav aria-label={title} className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-3 group-data-[compact=true]:px-2">
        {children}
      </nav>
      <div className="shrink-0 border-t p-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
        <Link href="/" title="Ke Beranda Website" aria-label="Ke Beranda Website"
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-xs font-semibold text-muted-foreground hover:bg-muted group-data-[compact=true]:justify-center">
          <House size={17} />
          <span className="group-data-[compact=true]:hidden">Ke Beranda Website</span>
        </Link>
      </div>
    </>
  );

  return (
    <Sheet open={sidebar.mobileOpen} onOpenChange={sidebar.setMobileOpen}>
      {sidebar.desktopOpen && (
        <aside data-compact={compact}
          className="group sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-card transition-[width] duration-200 data-[compact=true]:w-[72px] motion-reduce:transition-none lg:flex">
          <button type="button" title={label} aria-label={label}
            onClick={() => setCompact(!compact)}
            className="absolute -right-3 top-[50px] z-10 grid size-7 cursor-pointer place-items-center rounded-full border bg-card text-muted-foreground shadow-sm hover:text-primary">
            {compact ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
          {content}
        </aside>
      )}
      <SheetContent side="left" showCloseButton={false}
        className="gap-0 data-[side=left]:w-[min(19rem,90vw)]">
        <SheetTitle className="sr-only">Navigasi {title}</SheetTitle>
        {content}
      </SheetContent>
    </Sheet>
  );
}
