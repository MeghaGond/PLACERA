import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, ShieldCheck, Clock } from "lucide-react";

export default function Attendance() {
  const [drives, setDrives] = useState([]);
  const [driveId, setDriveId] = useState("");
  const [records, setRecords] = useState([]);
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState(null);

  const load = () => {
    api.get("/drives").then((r) => setDrives(r.data));
    api.get("/attendance/mine").then((r) => setRecords(r.data));
  };
  useEffect(() => { load(); }, []);

  const selected = drives.find((d) => d.id === driveId);

  const markAttendance = () => {
    if (!driveId) return toast.error("Select a drive");
    if (!navigator.geolocation) return toast.error("Geolocation not supported");

    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ latitude, longitude });
        try {
          const { data } = await api.post("/attendance/mark", { drive_id: driveId, latitude, longitude });
          if (data.status === "Present") toast.success(`Marked Present · ${data.distance_m}m from venue`);
          else toast.error(`Denied · you are ${data.distance_m}m away from venue`);
          load();
        } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
        finally { setBusy(false); }
      },
      () => { toast.error("Location permission denied"); setBusy(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div data-testid="attendance-page">
      <div className="label-eyebrow">Geo-fenced attendance</div>
      <h1 className="font-display font-bold text-3xl mt-1">Mark your presence</h1>
      <p className="text-muted-foreground mt-2">
        Attendance can only be marked during the drive's time window and inside the venue radius.
        The server verifies both.
      </p>

      <div className="grid lg:grid-cols-3 gap-6 mt-8">
        <div className="lg:col-span-2 card-elite p-6">
          <div className="label-eyebrow">Active drive</div>
          <div className="mt-3">
            <Select value={driveId} onValueChange={setDriveId}>
              <SelectTrigger data-testid="attn-drive-select"><SelectValue placeholder="Choose drive…" /></SelectTrigger>
              <SelectContent>
                {drives.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.company} · {d.role} · {d.date} ({d.start_time}–{d.end_time})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selected && (
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-700 p-3 bg-slate-50 rounded-md" data-testid="attn-window">
              <Clock className="h-4 w-4 text-primary" />
              Attendance window: <span className="font-mono font-semibold">{selected.start_time} – {selected.end_time}</span> on {selected.date}
            </div>
          )}

          <div className="mt-6 flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 grid place-items-center">
              <MapPin className="h-7 w-7 text-primary" />
            </div>
            <div>
              <div className="font-display font-bold text-lg">Location capture</div>
              <div className="text-sm text-muted-foreground">Browser will ask for permission; approve to proceed.</div>
            </div>
          </div>

          {coords && (
            <div className="mt-4 p-3 bg-slate-50 rounded-md font-mono text-xs">
              lat: {coords.latitude.toFixed(6)} · lng: {coords.longitude.toFixed(6)}
            </div>
          )}

          <Button className="mt-6" onClick={markAttendance} disabled={busy} data-testid="attn-mark-btn">
            <Navigation className="h-4 w-4 mr-2" /> {busy ? "Capturing location…" : "Mark Attendance"}
          </Button>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Your records</div>
          <div className="mt-4 space-y-3">
            {records.length === 0 && <div className="text-sm text-muted-foreground">No attendance yet.</div>}
            {records.map((r) => (
              <div key={r.id} className="border border-border rounded-md p-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm">{r.drive_company}</div>
                  <Badge className={r.status === "Present" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                    {r.status === "Present" && <ShieldCheck className="h-3 w-3 mr-1" />}
                    {r.status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground font-mono mt-1">
                  {r.distance_m}m · {r.timestamp?.slice(0, 16)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
