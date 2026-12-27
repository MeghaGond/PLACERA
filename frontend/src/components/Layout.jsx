import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, User, Briefcase, Handshake, CalendarClock,
  MapPin, LineChart, GraduationCap, Users, FileBarChart2, LogOut, ClipboardList,
} from "lucide-react";

const NAV = {
  student: [
    { to: "/student", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/student/profile", label: "Profile", icon: User },
    { to: "/student/jobs", label: "Jobs", icon: Briefcase },
    { to: "/student/applications", label: "Applications", icon: ClipboardList },
    { to: "/student/referrals", label: "Referrals", icon: Handshake },
    { to: "/student/drives", label: "Placement Drives", icon: CalendarClock },
    { to: "/student/attendance", label: "Attendance", icon: MapPin },
    { to: "/student/skill-gap", label: "Skill Gap", icon: LineChart },
  ],
  alumni: [
    { to: "/alumni", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/alumni/jobs", label: "My Jobs", icon: Briefcase },
    { to: "/alumni/referrals", label: "Referrals", icon: Handshake },
    { to: "/alumni/drives", label: "Placement Drives", icon: CalendarClock },
    { to: "/alumni/profile", label: "Profile", icon: User },
  ],
  admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/admin/students", label: "Students", icon: GraduationCap },
    { to: "/admin/alumni", label: "Alumni", icon: Users },
    { to: "/admin/jobs", label: "Approve Jobs", icon: Briefcase },
    { to: "/admin/drives", label: "Drives", icon: CalendarClock },
    { to: "/admin/attendance", label: "Attendance", icon: MapPin },
    { to: "/admin/analytics", label: "Analytics", icon: LineChart },
    { to: "/admin/reports", label: "Reports", icon: FileBarChart2 },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV[user?.role] || [];

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-white/60 backdrop-blur-xl sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-border">
          <div className="font-display font-black text-2xl tracking-tight">
            PLACERA<span className="text-primary">.</span>
          </div>
          <div className="label-eyebrow mt-1">Canara Engineering</div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              data-testid={`nav-${it.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-slate-700 hover:bg-slate-100"
                }`
              }
            >
              <it.icon className="h-4 w-4" />
              {it.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <div className="text-sm font-semibold truncate">{user?.name}</div>
          <div className="text-xs text-muted-foreground truncate mb-3">{user?.email}</div>
          <Button
            data-testid="logout-btn"
            variant="outline" size="sm" className="w-full"
            onClick={handleLogout}
          >
            <LogOut className="h-3.5 w-3.5 mr-2" /> Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="md:hidden sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-border px-4 py-3 flex items-center justify-between">
          <div className="font-display font-black text-xl">PLACERA<span className="text-primary">.</span></div>
          <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="logout-btn-mobile">
            <LogOut className="h-4 w-4" />
          </Button>
        </header>
        <div className="p-6 md:p-10 max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
