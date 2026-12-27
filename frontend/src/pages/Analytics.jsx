import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["#2563EB", "#4F46E5", "#0EA5E9", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];

export default function Analytics() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/analytics/admin").then((r) => setS(r.data)); }, []);

  const funnel = s ? [
    { name: "Jobs Posted", value: s.total_jobs },
    { name: "Approved", value: s.approved_jobs },
    { name: "Applications", value: s.total_applications },
    { name: "Attendance", value: s.attendance_present },
  ] : [];

  return (
    <div data-testid="analytics-page">
      <div className="label-eyebrow">Insights</div>
      <h1 className="font-display font-bold text-3xl mt-1">Analytics</h1>

      <div className="grid lg:grid-cols-2 gap-6 mt-8">
        <div className="card-elite p-6">
          <div className="label-eyebrow">Placement funnel</div>
          <div className="h-80 mt-4">
            <ResponsiveContainer>
              <BarChart data={funnel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Top skills</div>
          <div className="h-80 mt-4">
            <ResponsiveContainer>
              <BarChart data={s?.top_skills || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="skill" type="category" width={100} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Branch distribution</div>
          <div className="h-80 mt-4">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={s?.branch_distribution || []} dataKey="count" nameKey="branch" outerRadius={100} label>
                  {(s?.branch_distribution || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Snapshot</div>
          <dl className="mt-4 divide-y divide-border">
            {[
              ["Authorized students (dataset)", s?.total_students],
              ["Registered students", s?.registered_students],
              ["Total alumni", s?.total_alumni],
              ["Total drives", s?.total_drives],
              ["Present attendance", s?.attendance_present],
              ["Applications", s?.total_applications],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-3">
                <dt className="text-sm text-muted-foreground">{k}</dt>
                <dd className="font-display font-bold text-xl">{v ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
