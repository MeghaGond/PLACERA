import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Upload, X, FileText, Lock } from "lucide-react";

export default function StudentProfile() {
  const { user, refresh } = useAuth();
  const [f, setF] = useState({});
  const [newSkill, setNewSkill] = useState("");

  useEffect(() => { if (user) setF({ ...user }); }, [user]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    try {
      await api.patch("/users/me/student", {
        skills: f.skills || [], github: f.github || "", linkedin: f.linkedin || "", phone: f.phone || "",
      });
      await refresh();
      toast.success("Profile updated");
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (!s) return;
    setF({ ...f, skills: [...(f.skills || []), s] });
    setNewSkill("");
  };
  const removeSkill = (s) => setF({ ...f, skills: (f.skills || []).filter((x) => x !== s) });

  const uploadResume = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api.post("/users/me/resume", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await refresh();
      toast.success("Resume uploaded");
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail)); }
  };

  const downloadResume = async () => {
    try {
      const res = await api.get("/users/me/resume/file", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = user.resume_name || "resume";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div data-testid="student-profile">
      <div className="label-eyebrow">Profile</div>
      <h1 className="font-display font-bold text-3xl mt-1">Your details</h1>

      <div className="grid lg:grid-cols-3 gap-6 mt-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Official, dataset-controlled (read-only) */}
          <div className="card-elite p-6">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <div className="label-eyebrow">Official record (managed by Placement Officer)</div>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mt-4">
              <F label="Name" v={f.name || ""} disabled tid="pf-name" />
              <F label="USN" v={f.usn || ""} disabled tid="pf-usn" />
              <F label="Branch" v={f.branch || ""} disabled tid="pf-branch" />
              <F label="Semester" v={f.semester ?? ""} disabled tid="pf-sem" />
              <F label="CGPA" v={f.cgpa ?? ""} disabled tid="pf-cgpa" />
              <F label="Email" v={f.email || ""} disabled tid="pf-email" />
            </div>
          </div>

          {/* Student-editable */}
          <div className="card-elite p-6 space-y-4">
            <div className="label-eyebrow">Editable details</div>
            <div className="grid md:grid-cols-2 gap-4">
              <F label="Phone" v={f.phone || ""} on={set("phone")} tid="pf-phone" />
              <F label="GitHub" v={f.github || ""} on={set("github")} tid="pf-github" />
              <div className="md:col-span-2"><F label="LinkedIn" v={f.linkedin || ""} on={set("linkedin")} tid="pf-linkedin" /></div>
            </div>

            <div>
              <Label>Skills</Label>
              <div className="flex gap-2 mt-1">
                <Input value={newSkill} onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="e.g. Python" data-testid="pf-skill-input"
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())} />
                <Button type="button" onClick={addSkill} data-testid="pf-add-skill">Add</Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {(f.skills || []).map((s) => (
                  <Badge key={s} variant="secondary" className="pl-3 pr-1 py-1">
                    {s}
                    <button onClick={() => removeSkill(s)} className="ml-2 hover:bg-slate-200 rounded p-0.5" data-testid={`pf-rm-${s}`}>
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <Button onClick={save} data-testid="pf-save">Save Changes</Button>
          </div>
        </div>

        <div className="card-elite p-6 h-fit">
          <div className="label-eyebrow">Resume</div>
          {user?.resume_name ? (
            <button onClick={downloadResume}
              className="mt-4 w-full flex items-center gap-3 p-3 border border-border rounded-md hover:bg-slate-50 text-left" data-testid="resume-download-btn">
              <FileText className="h-5 w-5 text-primary shrink-0" />
              <div className="text-sm font-semibold truncate">{user.resume_name}</div>
            </button>
          ) : (
            <div className="mt-4 text-sm text-muted-foreground">No resume uploaded yet.</div>
          )}
          <label className="mt-4 inline-flex items-center gap-2 px-3 py-2 border border-border rounded-md cursor-pointer hover:bg-slate-50 text-sm font-semibold" data-testid="resume-upload-label">
            <Upload className="h-4 w-4" /> Upload PDF/DOCX
            <input type="file" accept=".pdf,.doc,.docx" onChange={uploadResume} className="hidden" data-testid="resume-upload-input" />
          </label>
          <p className="text-xs text-muted-foreground mt-3">Stored securely. Max 5 MB.</p>
        </div>
      </div>
    </div>
  );
}

function F({ label, v, on, disabled }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={v} onChange={on} disabled={disabled} />
    </div>
  );
}
