import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatApiError } from "@/lib/api";
import { CalendarClock, MapPin, Building } from "lucide-react";
import { Link } from "react-router-dom";

export default function PlacementDrives() {
  const { user } = useAuth();
  const [drives, setDrives] = useState([]);

  useEffect(() => { api.get("/drives").then((r) => setDrives(r.data)); }, []);

  const register = async (id) => {
    try {
      await api.post(`/drives/${id}/register`);
      toast.success("Registered for drive");
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div data-testid="drives-page">
      <div className="label-eyebrow">Placement drives</div>
      <h1 className="font-display font-bold text-3xl mt-1">On-Campus Drives</h1>
      <p className="text-muted-foreground mt-2">Register and mark GPS-verified attendance during the drive's time window.</p>

      <div className="grid md:grid-cols-2 gap-4 mt-6">
        {drives.length === 0 && <div className="text-muted-foreground">No drives scheduled.</div>}
        {drives.map((d) => (
          <div key={d.id} className="card-elite p-5" data-testid={`drive-${d.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display font-bold text-lg">{d.company}</div>
                <div className="text-sm text-muted-foreground">{d.role}</div>
              </div>
              <Building className="h-5 w-5 text-primary" />
            </div>
            <div className="mt-4 space-y-1 text-sm">
              <div className="flex items-center gap-2 text-slate-700">
                <CalendarClock className="h-4 w-4" /> {d.date} · <span className="font-mono">{d.start_time} – {d.end_time}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700"><MapPin className="h-4 w-4" /> {d.venue}</div>
            </div>
            <p className="text-xs text-muted-foreground mt-3 leading-relaxed">{d.description}</p>

            {user?.role === "student" && (
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => register(d.id)} data-testid={`drive-register-${d.id}`}>Register</Button>
                <Link to="/student/attendance" state={{ driveId: d.id }}>
                  <Button size="sm" data-testid={`drive-attn-${d.id}`}>Mark Attendance</Button>
                </Link>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
