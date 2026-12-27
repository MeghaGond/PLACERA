import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Briefcase, Handshake, CheckCircle2, Clock } from "lucide-react";

export default function AlumniDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get("/analytics/alumni").then((r) => setStats(r.data)); }, []);

  return (
    <div data-testid="alumni-dashboard">
      <div className="label-eyebrow">Alumni</div>
      <h1 className="font-display font-bold text-3xl mt-1">Hi {user?.name?.split(" ")[0]} 👋</h1>
      <p className="text-muted-foreground mt-2">Post opportunities and mentor students from your alma mater.</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <Card icon={Briefcase} label="Jobs Posted" value={stats?.my_jobs ?? "—"} />
        <Card icon={CheckCircle2} label="Approved Jobs" value={stats?.approved_jobs ?? "—"} />
        <Card icon={Handshake} label="Total Referrals" value={stats?.total_referrals ?? "—"} />
        <Card icon={Clock} label="Pending Referrals" value={stats?.pending_referrals ?? "—"} />
      </div>

      <div className="card-elite p-6 mt-8 max-w-2xl">
        <div className="label-eyebrow">Current company</div>
        <div className="font-display font-bold text-xl mt-1">{user?.current_company}</div>
        <div className="text-sm text-muted-foreground">{user?.current_position} · Graduated {user?.graduation_year}</div>
      </div>
    </div>
  );
}

function Card({ icon: Icon, label, value }) {
  return (
    <div className="card-elite p-5">
      <div className="flex items-start justify-between">
        <div className="label-eyebrow">{label}</div>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="font-display font-black text-3xl mt-3">{value}</div>
    </div>
  );
}
