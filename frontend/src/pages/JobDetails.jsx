import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Briefcase, MapPin, Calendar, DollarSign, ArrowLeft } from "lucide-react";

export default function JobDetails() {
  const { id } = useParams();
  const nav = useNavigate();
  const [job, setJob] = useState(null);
  const [gap, setGap] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/jobs/${id}`).then((r) => setJob(r.data)).catch(() => toast.error("Not found"));
    api.get(`/jobs/${id}/skill-gap`).then((r) => setGap(r.data)).catch(() => {});
  }, [id]);

  const apply = async () => {
    setBusy(true);
    try {
      await api.post(`/jobs/${id}/apply`);
      toast.success("Application submitted!");
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  if (!job) return <div className="text-muted-foreground">Loading…</div>;

  return (
    <div data-testid="job-details">
      <Button variant="ghost" size="sm" onClick={() => nav(-1)}><ArrowLeft className="h-4 w-4 mr-1" /> Back</Button>

      <div className="grid lg:grid-cols-3 gap-6 mt-4">
        <div className="lg:col-span-2 card-elite p-6">
          <div className="label-eyebrow">{job.company}</div>
          <h1 className="font-display font-bold text-3xl mt-1">{job.title}</h1>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mt-3">
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {job.location}</span>
            <span className="flex items-center gap-1"><DollarSign className="h-4 w-4" /> {job.salary}</span>
            <span className="flex items-center gap-1"><Briefcase className="h-4 w-4" /> {job.experience}</span>
            <span className="flex items-center gap-1"><Calendar className="h-4 w-4" /> Deadline {job.deadline}</span>
          </div>

          <div className="mt-6">
            <div className="label-eyebrow">Required skills</div>
            <div className="flex flex-wrap gap-2 mt-2">
              {(job.required_skills || []).map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
            </div>
          </div>

          <div className="mt-6">
            <div className="label-eyebrow">Description</div>
            <p className="mt-2 leading-relaxed text-slate-700 whitespace-pre-wrap">{job.description}</p>
          </div>

          <Button className="mt-6" onClick={apply} disabled={busy} data-testid="apply-btn">
            {busy ? "Submitting…" : "Apply Now"}
          </Button>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Skill Match</div>
          <div className="font-display font-black text-5xl mt-2">{gap?.match_percentage ?? 0}%</div>
          <div className="h-2 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-primary transition-all" style={{ width: `${gap?.match_percentage ?? 0}%` }} />
          </div>

          <div className="mt-6">
            <div className="text-xs font-semibold text-green-700 uppercase tracking-wider">You have</div>
            <div className="flex flex-wrap gap-1 mt-2">
              {(gap?.matching_skills || []).map((s) => <Badge key={s} className="bg-green-100 text-green-800 hover:bg-green-100">{s}</Badge>)}
              {gap?.matching_skills?.length === 0 && <span className="text-xs text-muted-foreground">None yet</span>}
            </div>
          </div>
          <div className="mt-4">
            <div className="text-xs font-semibold text-red-700 uppercase tracking-wider">Missing</div>
            <div className="flex flex-wrap gap-1 mt-2">
              {(gap?.missing_skills || []).map((s) => <Badge key={s} variant="destructive">{s}</Badge>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
