import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle } from "lucide-react";

export default function ApproveJobs() {
  const [jobs, setJobs] = useState([]);
  const load = () => api.get("/jobs/pending").then((r) => setJobs(r.data));
  useEffect(() => { load(); }, []);

  const act = async (id, status) => {
    try {
      await api.post(`/jobs/${id}/approval`, { status });
      toast.success(`Job ${status}`);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div data-testid="approve-jobs">
      <div className="label-eyebrow">Admin</div>
      <h1 className="font-display font-bold text-3xl mt-1">Approve Jobs</h1>
      <p className="text-muted-foreground mt-2">{jobs.length} pending job(s)</p>

      <div className="mt-6 space-y-3">
        {jobs.length === 0 && <div className="text-muted-foreground">All caught up! No pending jobs.</div>}
        {jobs.map((j) => (
          <div key={j.id} className="card-elite p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display font-bold text-lg">{j.title}</div>
                <div className="text-sm text-muted-foreground">{j.company} · {j.location} · {j.salary}</div>
                <div className="text-xs text-muted-foreground mt-1">Posted by: {j.posted_by_name}</div>
              </div>
              <Badge variant="secondary">{j.status}</Badge>
            </div>
            <div className="flex flex-wrap gap-1 mt-3">
              {(j.required_skills || []).map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
            </div>
            <p className="text-sm mt-3 text-slate-700 line-clamp-2">{j.description}</p>
            <div className="flex gap-2 mt-4">
              <Button size="sm" onClick={() => act(j.id, "approved")} data-testid={`job-approve-${j.id}`}>
                <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
              </Button>
              <Button size="sm" variant="destructive" onClick={() => act(j.id, "rejected")} data-testid={`job-reject-${j.id}`}>
                <XCircle className="h-4 w-4 mr-1" /> Reject
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
