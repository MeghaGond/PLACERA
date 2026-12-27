import { API_BASE } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export default function Reports() {
  const token = localStorage.getItem("placera_token");

  const download = async (path, filename) => {
    const res = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  const items = [
    { key: "students", label: "Student Report", desc: "Authorized students from the official eligibility dataset with registration status." },
    { key: "jobs", label: "Jobs Report", desc: "All jobs, statuses, and required skills." },
    { key: "attendance", label: "Attendance Report", desc: "All geo-verified attendance records." },
  ];

  return (
    <div data-testid="reports-page">
      <div className="label-eyebrow">Admin</div>
      <h1 className="font-display font-bold text-3xl mt-1">Reports</h1>
      <p className="text-muted-foreground mt-2">Export CSV reports for offline analysis.</p>

      <div className="grid md:grid-cols-2 gap-4 mt-6">
        {items.map((it) => (
          <div key={it.key} className="card-elite p-6" data-testid={`report-${it.key}`}>
            <div className="font-display font-bold text-lg">{it.label}</div>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{it.desc}</p>
            <Button className="mt-4" onClick={() => download(`/reports/${it.key}`, `${it.key}_report.csv`)} data-testid={`download-${it.key}`}>
              <Download className="h-4 w-4 mr-2" /> Download CSV
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
