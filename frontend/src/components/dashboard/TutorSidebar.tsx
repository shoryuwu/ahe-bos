"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  Users,
  PenTool,
  TrendingUp,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DashboardSidebar, type SidebarState } from "./DashboardSidebar";

const tutorNavItems = [
  { href: "/tutor", label: "Overview Tutor", icon: LayoutDashboard },
  { href: "/tutor/input-sesi", label: "Input Sesi Belajar", icon: PenTool, highlight: true },
  { href: "/tutor/jadwal", label: "Jadwal Mengajar", icon: Calendar },
  { href: "/tutor/siswa", label: "Daftar Siswa", icon: Users },
  { href: "/tutor/progress", label: "Progress Indikator", icon: TrendingUp },
  { href: "/tutor/asesmen", label: "Asesmen Kenaikan", icon: Award },
];

export function TutorSidebar({ sidebar }: { sidebar: SidebarState }) {
  const pathname = usePathname();
  return (
    <DashboardSidebar sidebar={sidebar} title="Tutor AHE" subtitle="Portal Pengajar">
      {tutorNavItems.map(({ href, label, icon: Icon, highlight }) => (
        <Link
          key={href}
          href={href}
          title={label}
          aria-label={label}
          aria-current={pathname === href ? "page" : undefined}
          onClick={() => sidebar.setMobileOpen(false)}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-colors group-data-[compact=true]:justify-center",
            pathname === href
              ? "bg-linear-to-r from-fuchsia-600 to-purple-600 text-white shadow-sm"
              : highlight
              ? "border border-fuchsia-200 bg-fuchsia-50 text-fuchsia-950 hover:bg-fuchsia-100"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Icon size={18} />
          <span className="group-data-[compact=true]:hidden">{label}</span>
        </Link>
      ))}
    </DashboardSidebar>
  );
}
