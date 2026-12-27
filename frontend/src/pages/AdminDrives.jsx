import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, CalendarClock, MapPin, Pencil } from "lucide-react";

const EMPTY = { company: "", role: "", date: "", start_time: "", end_time: "", venue: "", latitude: 12.8746, longitude: 74.8437, allowed_radius_m: 150, description: "" };

export default function AdminDrives() {
  const [drives, setDrives] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editDrive, setEditDrive] = useState(null);
  const [f, setF] = useState(EMPTY);

  const load = () => api.get("/drives").then((r) => setDrives(r.data));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error("Not supported");
    navigator.geolocation.getCurrentPosition(
      (pos) => setF((prev) => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude })),
      () => toast.error("Location denied"),
      { enableHighAccuracy: true }
    );
  };

  const validate = () => {
    if (!f.start_time || !f.end_time) return "Start time and end time are required";
    if (f.end_time <= f.start_time) return "End time must be later than start time";
    return null;
  };

  const submitCreate = async () => {
    const err = validate();
    if (err) return toast.error(err);
    try {
      await api.post("/drives", { ...f, latitude: Number(f.latitude), longitude: Number(f.longitude), allowed_radius_m: Number(f.allowed_radius_m) });
      toast.success("Drive created");
      setCreateOpen(false); setF(EMPTY); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const submitEdit = async () => {
    const err = validate();
    if (err) return toast.error(err);
    try {
      await api.patch(`/drives/${editDrive.id}`, { ...f, latitude: Number(f.latitude), longitude: Number(f.longitude), allowed_radius_m: Number(f.allowed_radius_m) });
      toast.success("Drive updated — new timing/location applies immediately");
      setEditDrive(null); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const del = async (id) => {
    if (!confirm("Delete this drive?")) return;
    try { await api.delete(`/drives/${id}`); toast.success("Deleted"); load(); }
    catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const openEdit = (d) => {
    setF({
      company: d.company, role: d.role, date: d.date,
      start_time: d.start_time || "", end_time: d.end_time || "",
      venue: d.venue, latitude: d.latitude, longitude: d.longitude,
      allowed_radius_m: d.allowed_radius_m, description: d.description || "",
    });
    setEditDrive(d);
  };

  const DriveForm = ({ onSubmit, testid }) => (
    <div className="space-y-3">
      <div className="grid md:grid-cols-2 gap-3">
        <F label="Company" v={f.company} on={set("company")} />
        <F label="Role" v={f.role} on={set("role")} />
        <F label="Date" v={f.date} on={set("date")} type="date" tid="drive-date" />
        <div className="grid grid-cols-2 gap-2">
          <F label="Start Time" v={f.start_time} on={set("start_time")} type="time" tid="drive-start-time" />
          <F label="End Time" v={f.end_time} on={set("end_time")} type="time" tid="drive-end-time" />
        </div>
        <div className="md:col-span-2"><F label="Venue" v={f.venue} on={set("venue")} /></div>
        <F label="Latitude" v={f.latitude} on={set("latitude")} type="number" />
        <F label="Longitude" v={f.longitude} on={set("longitude")} type="number" />
        <F label="Radius (m)" v={f.allowed_radius_m} on={set("allowed_radius_m")} type="number" />
        <div className="flex items-end">
          <Button type="button" variant="outline" size="sm" onClick={useMyLocation} data-testid="drive-use-loc">
            <MapPin className="h-4 w-4 mr-1" /> Use my location
          </Button>
        </div>
        <div className="md:col-span-2">
          <Label>Description</Label>
          <Textarea rows={3} value={f.description} onChange={set("description")} />
        </div>
      </div>
      <Button onClick={onSubmit} data-testid={testid}>Save Drive</Button>
    </div>
  );

  return (
    <div data-testid="admin-drives">
      <div className="flex items-center justify-between">
        <div>
          <div className="label-eyebrow">Admin</div>
          <h1 className="font-display font-bold text-3xl mt-1">Placement Drives</h1>
        </div>
        <Dialog open={createOpen} onOpenChange={(o) => { setCreateOpen(o); if (o) setF(EMPTY); }}>
          <DialogTrigger asChild>
            <Button data-testid="drive-new"><Plus className="h-4 w-4 mr-1" /> New Drive</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Create placement drive</DialogTitle></DialogHeader>
            <DriveForm onSubmit={submitCreate} testid="drive-submit" />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-6">
        {drives.map((d) => (
          <div key={d.id} className="card-elite p-5" data-testid={`admin-drive-${d.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display font-bold text-lg">{d.company}</div>
                <div className="text-sm text-muted-foreground">{d.role}</div>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" onClick={() => openEdit(d)} data-testid={`drive-edit-${d.id}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => del(d.id)} data-testid={`drive-del-${d.id}`}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            </div>
            <div className="mt-3 text-sm space-y-1">
              <div className="flex items-center gap-2"><CalendarClock className="h-4 w-4" /> {d.date} · {d.start_time} – {d.end_time}</div>
              <div className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {d.venue}</div>
              <div className="text-xs text-muted-foreground font-mono">
                {d.latitude?.toFixed(6)}, {d.longitude?.toFixed(6)} · r={d.allowed_radius_m}m
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!editDrive} onOpenChange={(o) => !o && setEditDrive(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Edit drive — {editDrive?.company}</DialogTitle></DialogHeader>
          <DriveForm onSubmit={submitEdit} testid="drive-edit-submit" />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function F({ label, v, on, type = "text", tid }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type={type} value={v} onChange={on} data-testid={tid} />
    </div>
  );
}
