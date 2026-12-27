import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import ReferralChat from "@/components/ReferralChat";
import { CheckCircle2, XCircle, MessageSquare } from "lucide-react";

export default function AlumniReferrals() {
  const [refs, setRefs] = useState([]);
  const [feedback, setFeedback] = useState({});
  const [chatRef, setChatRef] = useState(null);

  const load = () => api.get("/referrals/mine").then((r) => setRefs(r.data));
  useEffect(() => { load(); }, []);

  const act = async (id, status) => {
    try {
      await api.post(`/referrals/${id}/action`, { status, feedback: feedback[id] || "" });
      toast.success(`Referral ${status}`);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const badge = (s) => s === "approved" ? "bg-green-100 text-green-800" : s === "rejected" ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800";

  return (
    <div data-testid="alumni-referrals">
      <div className="label-eyebrow">Referral requests</div>
      <h1 className="font-display font-bold text-3xl mt-1">Help students land opportunities</h1>

      <div className="mt-6 space-y-3">
        {refs.length === 0 && <div className="text-muted-foreground">No referral requests yet.</div>}
        {refs.map((r) => (
          <div key={r.id} className="card-elite p-5" data-testid={`alum-ref-${r.id}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display font-bold text-lg">{r.student_name}</div>
                <div className="text-sm text-muted-foreground font-mono">{r.student_usn} · {r.student_email}</div>
              </div>
              <Badge className={badge(r.status)}>{r.status}</Badge>
            </div>
            <p className="mt-3 text-sm text-slate-700 leading-relaxed">{r.message}</p>

            {r.status === "pending" && (
              <div className="mt-4 space-y-2">
                <Textarea placeholder="Optional feedback…" rows={2}
                  value={feedback[r.id] || ""} onChange={(e) => setFeedback({ ...feedback, [r.id]: e.target.value })}
                  data-testid={`alum-ref-feedback-${r.id}`} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => act(r.id, "approved")} data-testid={`alum-ref-approve-${r.id}`}>
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => act(r.id, "rejected")} data-testid={`alum-ref-reject-${r.id}`}>
                    <XCircle className="h-4 w-4 mr-1" /> Reject
                  </Button>
                </div>
              </div>
            )}
            {r.feedback && <div className="mt-3 text-xs text-slate-700"><strong>Feedback:</strong> {r.feedback}</div>}

            <Button size="sm" variant="outline" className="mt-3" onClick={() => setChatRef(r)} data-testid={`alum-ref-chat-${r.id}`}>
              <MessageSquare className="h-3.5 w-3.5 mr-1" /> Open Chat
            </Button>
          </div>
        ))}
      </div>

      <ReferralChat referral={chatRef} open={!!chatRef} onOpenChange={(o) => !o && setChatRef(null)} />
    </div>
  );
}
