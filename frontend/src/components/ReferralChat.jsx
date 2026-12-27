import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Paperclip, Link2, Send, FileText, Loader2 } from "lucide-react";

export default function ReferralChat({ referral, open, onOpenChange }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [showLink, setShowLink] = useState(false);
  const [sending, setSending] = useState(false);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const load = async () => {
    if (!referral) return;
    try {
      const { data } = await api.get(`/referrals/${referral.id}/messages`);
      setMessages(data);
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  useEffect(() => { if (open) load(); /* eslint-disable-next-line */ }, [open, referral?.id]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendText = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await api.post(`/referrals/${referral.id}/messages`, { text: text.trim() });
      setText(""); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setSending(false); }
  };

  const sendLink = async () => {
    if (!link.trim()) return;
    setSending(true);
    try {
      await api.post(`/referrals/${referral.id}/messages`, { text: text.trim() || "Shared a link", link: link.trim() });
      setLink(""); setText(""); setShowLink(false); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setSending(false); }
  };

  const sendFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("File too large (max 5 MB)");
    const fd = new FormData();
    fd.append("file", file);
    setSending(true);
    try {
      await api.post(`/referrals/${referral.id}/files`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      load();
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail)); }
    finally { setSending(false); }
  };

  const downloadFile = async (msg) => {
    try {
      const res = await api.get(`/referrals/files/${msg.id}`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url; a.download = msg.file.filename;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const peerName = user?.role === "student" ? referral?.alumni_name : referral?.student_name;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="referral-chat-dialog">
        <DialogHeader>
          <DialogTitle>Chat with {peerName}</DialogTitle>
        </DialogHeader>

        <div className="h-80 overflow-y-auto space-y-3 pr-1 py-2" data-testid="chat-messages">
          {messages.length === 0 && (
            <div className="text-sm text-muted-foreground text-center pt-10">No messages yet. Say hello!</div>
          )}
          {messages.map((m) => {
            const mine = m.sender_id === user?.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${mine ? "bg-primary text-primary-foreground" : "bg-slate-100 text-slate-800"}`}>
                  {m.message_type === "file" && m.file ? (
                    <button onClick={() => downloadFile(m)} className="flex items-center gap-2 underline underline-offset-2" data-testid={`chat-file-${m.id}`}>
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">{m.file.filename}</span>
                      <span className="text-xs opacity-70">({Math.round(m.file.size / 1024)} KB)</span>
                    </button>
                  ) : m.message_type === "link" && m.link ? (
                    <div>
                      {m.text && <div>{m.text}</div>}
                      <a href={m.link} target="_blank" rel="noopener noreferrer"
                         className="underline underline-offset-2 break-all" data-testid={`chat-link-${m.id}`}>
                        {m.link}
                      </a>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap">{m.text}</div>
                  )}
                  <div className={`text-[10px] mt-1 ${mine ? "opacity-70" : "text-muted-foreground"}`}>
                    {m.sender_name} · {m.created_at?.slice(11, 16)}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {showLink && (
          <div className="flex gap-2">
            <Input placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} data-testid="chat-link-input" />
            <Button size="sm" variant="outline" onClick={sendLink} disabled={sending} data-testid="chat-send-link">Add Link</Button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Input
            placeholder="Type a message…" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText()}
            data-testid="chat-message-input"
          />
          <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" onChange={sendFile} className="hidden" data-testid="chat-file-input" />
          <Button size="icon" variant="outline" onClick={() => fileRef.current?.click()} disabled={sending} title="Attach file" data-testid="chat-attach-btn">
            <Paperclip className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" onClick={() => setShowLink((s) => !s)} title="Add link" data-testid="chat-link-btn">
            <Link2 className="h-4 w-4" />
          </Button>
          <Button size="icon" onClick={sendText} disabled={sending} title="Send" data-testid="chat-send-btn">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
