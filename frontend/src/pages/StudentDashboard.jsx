import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Progress } from "@/components/ui/progress";
import { Briefcase, Handshake, CalendarClock, Target, MapPin, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [drives, setDrives] = useState([]);

  useEffect(() => {
    api.get("/analytics/student").then((r) => setStats(r.data)).catch(() => {});
    api.get("/drives").then((r) => setDrives(r.data.slice(0, 3))).catch(() => {});
  }, []);

  return (
    <div data-testid="student-dashboard">
      <div className="label-eyebrow">Welcome back</div>
      <h1 className="font-display font-bold text-3xl lg:text-4xl mt-1">Hi {user?.name?.split(" ")[0]} 👋</h1>
      <p className="text-muted-foreground mt-2">Here's a snapshot of your placement journey.</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <StatCard icon={Briefcase} label="Jobs Applied" value={stats?.jobs_applied ?? "—"} tid="stat-jobs" />
        <StatCard icon={Handshake} label="Referrals Pending" value={stats?.referrals_pending ?? "—"} tid="stat-refs" />
        <StatCard icon={CalendarClock} label="Upcoming Drives" value={stats?.upcoming_drives ?? "—"} tid="stat-drives" />
        <StatCard icon={MapPin} label="Attendance Marked" value={stats?.attendance_count ?? "—"} tid="stat-attn" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-8">
        <div className="lg:col-span-2 card-elite p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="label-eyebrow">Placement Readiness</div>
              <div className="font-display font-black text-5xl mt-2">{stats?.placement_readiness ?? 0}%</div>
            </div>
            <Target className="h-10 w-10 text-primary" />
          </div>
          <Progress value={stats?.placement_readiness ?? 0} className="mt-6" data-testid="readiness-bar" />
          <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
            Boost your score: upload your resume, add 3+ skills, and update your CGPA & links.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/student/profile" className="text-sm font-semibold text-primary hover:underline" data-testid="cta-profile">Update Profile →</Link>
            <Link to="/student/jobs" className="text-sm font-semibold text-primary hover:underline" data-testid="cta-jobs">Browse Jobs →</Link>
          </div>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Upcoming Drives</div>
          <div className="mt-4 space-y-3">
            {drives.length === 0 && <div className="text-sm text-muted-foreground">No upcoming drives yet.</div>}
            {drives.map((d) => (
              <Link key={d.id} to="/student/drives" className="block p-3 border border-border rounded-md hover:bg-slate-50">
                <div className="font-semibold text-sm">{d.company} · {d.role}</div>
                <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                  <CalendarClock className="h-3 w-3" /> {d.date} · {d.time}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tid }) {
  return (
    <div className="card-elite p-5" data-testid={tid}>
      <div className="flex items-start justify-between">
        <div className="label-eyebrow">{label}</div>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="font-display font-black text-3xl mt-3">{value}</div>
    </div>
  );
}
