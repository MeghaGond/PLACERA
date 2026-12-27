import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import ReferralChat from "@/components/ReferralChat";
import { MessageSquare } from "lucide-react";

export default function Referrals() {
  const [alumni, setAlumni] = useState([]);
  const [refs, setRefs] = useState([]);
  const [alumniId, setAlumniId] = useState("");
  const [message, setMessage] = useState("");
  const [chatRef, setChatRef] = useState(null);

  const load = () => {
    api.get("/users/alumni/directory").then((r) => setAlumni(r.data));
    api.get("/referrals/mine").then((r) => setRefs(r.data));
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (!alumniId || !message) return toast.error("Pick an alumni and add a message");
    try {
      await api.post("/referrals", { alumni_id: alumniId, message });
      toast.success("Referral requested");
      setAlumniId(""); setMessage("");
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const statusColor = (s) => s === "approved" ? "bg-green-100 text-green-800" : s === "rejected" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800";

  return (
    <div data-testid="student-referrals">
      <div className="label-eyebrow">Referrals</div>
      <h1 className="font-display font-bold text-3xl mt-1">Request Alumni Referrals</h1>

      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="card-elite p-6">
          <div className="label-eyebrow">New request</div>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Alumni</Label>
              <Select value={alumniId} onValueChange={setAlumniId}>
                <SelectTrigger data-testid="ref-alumni-select"><SelectValue placeholder="Choose alumni…" /></SelectTrigger>
                <SelectContent>
                  {alumni.map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.name} · {a.current_company} · {a.current_position}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Message</Label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
                placeholder="Introduce yourself and mention what role you're interested in…" data-testid="ref-message" />
            </div>
            <Button onClick={submit} data-testid="ref-submit">Request Referral</Button>
          </div>
        </div>

        <div className="card-elite p-6">
          <div className="label-eyebrow">Your requests</div>
          <div className="mt-4 space-y-3">
            {refs.length === 0 && <div className="text-sm text-muted-foreground">No referrals yet.</div>}
            {refs.map((r) => (
              <div key={r.id} className="border border-border rounded-md p-3" data-testid={`ref-item-${r.id}`}>
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-sm">{r.alumni_name} · {r.alumni_company}</div>
                  <Badge className={statusColor(r.status)}>{r.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1 truncate">{r.message}</p>
                {r.feedback && <p className="text-xs mt-2 text-slate-700"><strong>Feedback:</strong> {r.feedback}</p>}
                <Button size="sm" variant="outline" className="mt-3" onClick={() => setChatRef(r)} data-testid={`ref-chat-${r.id}`}>
                  <MessageSquare className="h-3.5 w-3.5 mr-1" /> Open Chat
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ReferralChat referral={chatRef} open={!!chatRef} onOpenChange={(o) => !o && setChatRef(null)} />
    </div>
  );
}
