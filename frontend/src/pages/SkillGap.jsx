import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function SkillGap() {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState("");
  const [gap, setGap] = useState(null);

  useEffect(() => { api.get("/jobs", { params: { limit: 100 } }).then((r) => setJobs(r.data.jobs)); }, []);
  useEffect(() => { if (jobId) api.get(`/jobs/${jobId}/skill-gap`).then((r) => setGap(r.data)); }, [jobId]);

  return (
    <div data-testid="skillgap-page">
      <div className="label-eyebrow">Skill Gap Analysis</div>
      <h1 className="font-display font-bold text-3xl mt-1">Match your skills to any job</h1>

      <div className="card-elite p-6 mt-6 max-w-2xl">
        <Select value={jobId} onValueChange={setJobId}>
          <SelectTrigger data-testid="sg-job-select"><SelectValue placeholder="Choose a job to compare…" /></SelectTrigger>
          <SelectContent>
            {jobs.map((j) => <SelectItem key={j.id} value={j.id}>{j.title} · {j.company}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {gap && (
        <div className="mt-8 grid lg:grid-cols-3 gap-6">
          <div className="card-elite p-6">
            <div className="label-eyebrow">Match Score</div>
            <div className="font-display font-black text-6xl mt-2">{gap.match_percentage}%</div>
            <Progress value={gap.match_percentage} className="mt-4" />
          </div>
          <div className="card-elite p-6">
            <div className="text-xs font-semibold text-green-700 uppercase tracking-wider">Matching Skills</div>
            <div className="flex flex-wrap gap-1 mt-3">
              {gap.matching_skills.map((s) => <Badge key={s} className="bg-green-100 text-green-800 hover:bg-green-100">{s}</Badge>)}
              {gap.matching_skills.length === 0 && <span className="text-sm text-muted-foreground">None yet</span>}
            </div>
          </div>
          <div className="card-elite p-6">
            <div className="text-xs font-semibold text-red-700 uppercase tracking-wider">Skills to Learn</div>
            <div className="flex flex-wrap gap-1 mt-3">
              {gap.missing_skills.map((s) => <Badge key={s} variant="destructive">{s}</Badge>)}
              {gap.missing_skills.length === 0 && <span className="text-sm text-muted-foreground">You're covered!</span>}
            </div>
            {gap.recommended_skills?.length > 0 && (
              <div className="mt-4 text-xs text-muted-foreground">
                <strong>Recommended:</strong> {gap.recommended_skills.join(", ")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
