import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, Briefcase, MapPin, ArrowRight } from "lucide-react";

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const load = () => {
    api.get("/jobs", { params: { search, skill, location, page, limit } })
      .then((r) => { setJobs(r.data.jobs); setTotal(r.data.total); });
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page]);

  return (
    <div data-testid="jobs-page">
      <div className="label-eyebrow">Job board</div>
      <h1 className="font-display font-bold text-3xl mt-1">Explore Opportunities</h1>

      <div className="card-elite p-4 mt-6 grid md:grid-cols-4 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search title, company…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" data-testid="jobs-search" />
        </div>
        <Input placeholder="Skill" value={skill} onChange={(e) => setSkill(e.target.value)} data-testid="jobs-skill" />
        <div className="flex gap-2">
          <Input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} data-testid="jobs-location" />
          <Button onClick={() => { setPage(1); load(); }} data-testid="jobs-filter-apply">Filter</Button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {jobs.length === 0 && <div className="text-sm text-muted-foreground">No approved jobs yet.</div>}
        {jobs.map((j) => (
          <div key={j.id} className="card-elite p-5 flex flex-col md:flex-row md:items-center gap-4" data-testid={`job-${j.id}`}>
            <div className="flex-1 min-w-0">
              <div className="font-display font-bold text-lg">{j.title}</div>
              <div className="text-sm text-muted-foreground mt-1 flex items-center gap-4 flex-wrap">
                <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {j.company}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {j.location}</span>
                <span className="font-mono">{j.salary}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-3">
                {(j.required_skills || []).slice(0, 5).map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
              </div>
            </div>
            <Link to={`/student/jobs/${j.id}`}>
              <Button variant="outline" data-testid={`job-view-${j.id}`}>View <ArrowRight className="h-4 w-4 ml-1" /></Button>
            </Link>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mt-6">
        <div className="text-sm text-muted-foreground">Total: {total}</div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)} data-testid="page-prev">Prev</Button>
          <Button variant="outline" size="sm" disabled={page * limit >= total} onClick={() => setPage(page + 1)} data-testid="page-next">Next</Button>
        </div>
      </div>
    </div>
  );
}
