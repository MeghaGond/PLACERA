import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";

export default function AlumniJobs() {
  const [jobs, setJobs] = useState([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", company: "", location: "", description: "", required_skills: "", salary: "", experience: "", deadline: "", apply_link: "" });

  const load = () => api.get("/jobs").then((r) => setJobs(r.data.jobs));
  useEffect(() => { load(); }, []);

  const submit = async () => {
    try {
      await api.post("/jobs", { ...f, required_skills: f.required_skills.split(",").map((s) => s.trim()).filter(Boolean) });
      toast.success("Job submitted for approval");
      setOpen(false); load();
      setF({ title: "", company: "", location: "", description: "", required_skills: "", salary: "", experience: "", deadline: "", apply_link: "" });
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const del = async (id) => {
    try { await api.delete(`/jobs/${id}`); toast.success("Deleted"); load(); }
    catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div data-testid="alumni-jobs">
      <div className="flex items-center justify-between">
        <div>
          <div className="label-eyebrow">My postings</div>
          <h1 className="font-display font-bold text-3xl mt-1">Job listings</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="alum-new-job"><Plus className="h-4 w-4 mr-1" /> New Job</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Post a new job</DialogTitle></DialogHeader>
            <div className="grid md:grid-cols-2 gap-3">
              <F label="Title" v={f.title} on={set("title")} />
              <F label="Company" v={f.company} on={set("company")} />
              <F label="Location" v={f.location} on={set("location")} />
              <F label="Salary" v={f.salary} on={set("salary")} />
              <F label="Experience" v={f.experience} on={set("experience")} />
              <F label="Deadline" v={f.deadline} on={set("deadline")} type="date" />
              <F label="Apply Link" v={f.apply_link} on={set("apply_link")} />
              <F label="Required Skills (comma-separated)" v={f.required_skills} on={set("required_skills")} />
              <div className="md:col-span-2">
                <Label>Description</Label>
                <Textarea rows={4} value={f.description} onChange={set("description")} data-testid="alum-job-desc" />
              </div>
            </div>
            <Button onClick={submit} data-testid="alum-job-submit">Submit for Approval</Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-6 grid md:grid-cols-2 gap-4">
        {jobs.length === 0 && <div className="text-muted-foreground">No jobs posted.</div>}
        {jobs.map((j) => (
          <div key={j.id} className="card-elite p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display font-bold text-lg">{j.title}</div>
                <div className="text-sm text-muted-foreground">{j.company} · {j.location}</div>
              </div>
              <Badge variant={j.status === "approved" ? "default" : j.status === "rejected" ? "destructive" : "secondary"}>{j.status}</Badge>
            </div>
            <div className="flex flex-wrap gap-1 mt-3">
              {(j.required_skills || []).slice(0, 5).map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
            </div>
            <Button variant="ghost" size="sm" className="mt-3 text-red-600" onClick={() => del(j.id)} data-testid={`alum-del-${j.id}`}>
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function F({ label, v, on, type = "text" }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type={type} value={v} onChange={on} />
    </div>
  );
}
