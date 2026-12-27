import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function AdminAttendance() {
  const [recs, setRecs] = useState([]);
  useEffect(() => { api.get("/attendance").then((r) => setRecs(r.data)); }, []);

  return (
    <div data-testid="admin-attendance">
      <div className="label-eyebrow">Admin</div>
      <h1 className="font-display font-bold text-3xl mt-1">Attendance Records</h1>
      <p className="text-muted-foreground mt-2">All geo-verified attendance across drives.</p>

      <div className="card-elite mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>USN</TableHead>
              <TableHead>Drive</TableHead>
              <TableHead>Distance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recs.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No records yet.</TableCell></TableRow>}
            {recs.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-semibold">{r.student_name}</TableCell>
                <TableCell className="font-mono text-xs">{r.student_usn}</TableCell>
                <TableCell>{r.drive_company}</TableCell>
                <TableCell className="font-mono text-xs">{r.distance_m}m</TableCell>
                <TableCell>
                  <Badge className={r.status === "Present" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{r.status}</Badge>
                </TableCell>
                <TableCell className="text-xs font-mono">{r.timestamp?.slice(0, 16)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
