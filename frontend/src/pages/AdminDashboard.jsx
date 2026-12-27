import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { GraduationCap, Users, Briefcase, CheckCircle2, Clock, CalendarClock, MapPin, ClipboardList } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";

const COLORS = ["#2563EB", "#4F46E5", "#0EA5E9", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/analytics/admin").then((r) => setS(r.data)); }, []);

  return (
    <div data-testid="admin-dashboard">
      <div className="label-eyebrow">Placement Officer</div>
      <h1 className="font-display font-bold text-3xl mt-1">Command Center</h1>
      <p className="text-muted-foreground mt-2">Everything you need to run placements — in one screen.</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <Card icon={GraduationCap} label="Authorized Students" value={s?.total_students} />
        <Card icon={GraduationCap} label="Registered Students" value={s?.registered_students} />
        <Card icon={Users} label="Alumni" value={s?.total_alumni} />
        <Card icon={Briefcase} label="Total Jobs" value={s?.total_jobs} />
        <Card icon={CheckCircle2} label="Approved Jobs" value={s?.approved_jobs} />
        <Card icon={Clock} label="Pending Jobs" value={s?.pending_jobs} />
        <Card icon={CalendarClock} label="Drives" value={s?.total_drives} />
        <Card icon={MapPin} label="Attendance (Present)" value={s?.attendance_present} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <div className="card-elite p-6">
          <div className="label-eyebrow">Most demanded skills</div>
          <div className="h-72 mt-4">
            <ResponsiveContainer>
              <BarChart data={s?.top_skills || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Branch distribution</div>
          <div className="h-72 mt-4">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={s?.branch_distribution || []} dataKey="count" nameKey="branch" innerRadius={50} outerRadius={90} label>
                  {(s?.branch_distribution || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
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
      <div className="font-display font-black text-3xl mt-3">{value ?? "—"}</div>
    </div>
  );
}
