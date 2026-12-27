import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Trash2, Search, UserPlus } from "lucide-react";

const EMPTY = { name: "", usn: "", email: "", phone: "", branch: "", semester: "", cgpa: "" };

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY);

  const load = () => api.get("/users/dataset/students", { params: { search: q } }).then((r) => setStudents(r.data));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async () => {
    if (!f.name || !f.usn || !f.email) return toast.error("Name, USN and email are required");
    try {
      await api.post("/users/dataset/students", {
        ...f,
        semester: f.semester ? Number(f.semester) : null,
        cgpa: f.cgpa ? Number(f.cgpa) : null,
      });
      toast.success("Student added to authorized dataset");
      setOpen(false); setF(EMPTY); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const del = async (s) => {
    if (!confirm(`Remove ${s.name} from the authorized dataset? Their account (if registered) will also be deactivated.`)) return;
    try { await api.delete(`/users/dataset/students/${s.id}`); toast.success("Removed"); load(); }
    catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div data-testid="manage-students">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="label-eyebrow">Admin · Student Dataset</div>
          <h1 className="font-display font-bold text-3xl mt-1">Authorized Students</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Official eligibility list — only these emails can register a student account.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="dataset-add-btn"><UserPlus className="h-4 w-4 mr-1" /> Add Student</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add authorized student</DialogTitle></DialogHeader>
            <div className="grid md:grid-cols-2 gap-3">
              <F label="Name" v={f.name} on={set("name")} tid="ds-name" />
              <F label="USN" v={f.usn} on={set("usn")} tid="ds-usn" />
              <F label="Email" v={f.email} on={set("email")} type="email" tid="ds-email" />
              <F label="Phone" v={f.phone} on={set("phone")} tid="ds-phone" />
              <F label="Branch" v={f.branch} on={set("branch")} tid="ds-branch" />
              <F label="Semester" v={f.semester} on={set("semester")} type="number" tid="ds-sem" />
              <F label="CGPA" v={f.cgpa} on={set("cgpa")} type="number" tid="ds-cgpa" />
            </div>
            <Button onClick={add} data-testid="ds-submit">Add to Dataset</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="card-elite p-4 mt-6 max-w-md flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name, USN, email…" value={q} onChange={(e) => setQ(e.target.value)}
            className="pl-9" data-testid="students-search"
            onKeyDown={(e) => e.key === "Enter" && load()} />
        </div>
        <Button variant="outline" onClick={load} data-testid="students-search-btn">Search</Button>
      </div>

      <div className="card-elite mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>USN</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Sem</TableHead>
              <TableHead>CGPA</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.map((s) => (
              <TableRow key={s.id} data-testid={`ds-row-${s.id}`}>
                <TableCell className="font-semibold">{s.name}</TableCell>
                <TableCell className="font-mono text-xs">{s.usn}</TableCell>
                <TableCell>{s.branch}</TableCell>
                <TableCell>{s.semester}</TableCell>
                <TableCell>{s.cgpa ?? "—"}</TableCell>
                <TableCell className="text-xs">{s.email}</TableCell>
                <TableCell>
                  <Badge className={s.registration_status === "active" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}>
                    {s.registration_status === "active" ? "Registered" : "Pending"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={() => del(s)} data-testid={`ds-del-${s.id}`}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="text-xs text-muted-foreground mt-3 font-mono">Total authorized: {students.length}</div>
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
