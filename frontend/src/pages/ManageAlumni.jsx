import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2 } from "lucide-react";

export default function ManageAlumni() {
  const [alumni, setAlumni] = useState([]);

  const load = () => api.get("/users/alumni").then((r) => setAlumni(r.data));
  useEffect(() => { load(); }, []);

  const del = async (id) => {
    if (!confirm("Delete this alumni?")) return;
    try { await api.delete(`/users/alumni/${id}`); toast.success("Deleted"); load(); }
    catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div data-testid="manage-alumni">
      <div className="label-eyebrow">Admin</div>
      <h1 className="font-display font-bold text-3xl mt-1">Manage Alumni</h1>

      <div className="card-elite mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Position</TableHead>
              <TableHead>Grad Year</TableHead>
              <TableHead>Email</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {alumni.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-semibold">{a.name}</TableCell>
                <TableCell>{a.current_company}</TableCell>
                <TableCell>{a.current_position}</TableCell>
                <TableCell>{a.graduation_year}</TableCell>
                <TableCell className="text-xs">{a.email}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={() => del(a.id)} data-testid={`alum-del-${a.id}`}>
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
