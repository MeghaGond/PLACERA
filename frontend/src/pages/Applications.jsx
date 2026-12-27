import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Applications() {
  const [apps, setApps] = useState([]);
  useEffect(() => { api.get("/jobs/applications/mine").then((r) => setApps(r.data)); }, []);

  return (
    <div data-testid="applications-page">
      <div className="label-eyebrow">Your submissions</div>
      <h1 className="font-display font-bold text-3xl mt-1">Applications</h1>

      <div className="card-elite mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Job</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Applied</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {apps.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">No applications yet.</TableCell></TableRow>}
            {apps.map((a) => (
              <TableRow key={a.id} data-testid={`app-row-${a.id}`}>
                <TableCell className="font-semibold">{a.job_title}</TableCell>
                <TableCell>{a.company}</TableCell>
                <TableCell><Badge variant="secondary">{a.status}</Badge></TableCell>
                <TableCell className="text-xs text-muted-foreground font-mono">{a.created_at?.slice(0, 10)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
