"use client";

import {
  LayoutDashboard,
  Users,
  UserCheck,
  GraduationCap,
  TrendingUp,
  FileText,
  Settings,
  FolderOpen,
  ClipboardList,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DashboardSidebar, type SidebarState } from "./DashboardSidebar";

export const adminMenuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "pendaftaran", label: "Pendaftaran (PPDB)", icon: ClipboardList },
  { id: "siswa", label: "Data Siswa", icon: Users },
  { id: "orangtua", label: "Orang Tua", icon: UserCheck },
  { id: "guru", label: "Tutor & Guru", icon: GraduationCap },
  { id: "kelas", label: "Program & Kelas", icon: FolderOpen },
  { id: "monitoring", label: "Monitoring KBM", icon: TrendingUp },
  { id: "kenaikan-level", label: "Kenaikan Level", icon: Award },
  { id: "laporan", label: "Laporan & PDF", icon: FileText },
  { id: "pengaturan", label: "Pengaturan & CMS", icon: Settings },
];

interface AdminSidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sidebar: SidebarState;
  pendingPendaftaranCount: number;
}

export function AdminSidebar({ activeTab, setActiveTab, sidebar, pendingPendaftaranCount }: AdminSidebarProps) {
  return (
    <DashboardSidebar sidebar={sidebar} title="Admin AHE" subtitle="Karang Joang">
      {adminMenuItems.map(({ id, label, icon: Icon }) => {
        const pending = id === "pendaftaran" && pendingPendaftaranCount > 0;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={pending ? label + " (" + pendingPendaftaranCount + " menunggu)" : label}
            aria-current={activeTab === id ? "page" : undefined}
            onClick={() => {
              setActiveTab(id);
              sidebar.setMobileOpen(false);
            }}
            className={cn(
              "relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-colors group-data-[compact=true]:justify-center",
              activeTab === id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon size={18} />
            <span className="group-data-[compact=true]:hidden">{label}</span>
            {pending && (
              <span className="ml-auto rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white group-data-[compact=true]:absolute group-data-[compact=true]:top-0 group-data-[compact=true]:right-0">
                {pendingPendaftaranCount}
              </span>
            )}
          </button>
        );
      })}
    </DashboardSidebar>
  );
}
