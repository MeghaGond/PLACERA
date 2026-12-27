import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ShieldCheck } from "lucide-react";

export default function Register() {
  const [role, setRole] = useState("student");
  return (
    <div className="min-h-screen gradient-mesh flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-white border border-border rounded-2xl p-8 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="label-eyebrow">Create account</div>
            <h1 className="font-display font-bold text-3xl mt-1">Join PLACERA</h1>
          </div>
          <Link to="/" className="font-display font-black text-2xl">PLACERA<span className="text-primary">.</span></Link>
        </div>

        <Tabs value={role} onValueChange={setRole} className="mt-6">
          <TabsList className="grid grid-cols-2 w-full max-w-sm">
            <TabsTrigger value="student" data-testid="reg-tab-student">Student</TabsTrigger>
            <TabsTrigger value="alumni" data-testid="reg-tab-alumni">Alumni</TabsTrigger>
          </TabsList>
          <div className="mt-3 text-xs text-muted-foreground bg-slate-50 border border-border rounded-md px-3 py-2" data-testid="reg-admin-hint">
            Looking for the <strong>Placement Officer (Admin)</strong> login? Admin accounts are pre-created by the
            system and cannot self-register — go to the{" "}
            <Link to="/login" className="text-primary font-semibold hover:underline">Login page</Link> and select
            the <strong>Admin</strong> tab there.
          </div>
          <TabsContent value="student"><StudentForm /></TabsContent>
          <TabsContent value="alumni"><AlumniForm /></TabsContent>
        </Tabs>

        <div className="text-sm text-muted-foreground mt-6 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-semibold hover:underline" data-testid="go-login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}

function StudentForm() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return toast.error("Passwords do not match");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/register/student", { email: f.email, password: f.password });
      login(data.access_token, data.user);
      toast.success(`Welcome, ${data.user.name}! Your official details were loaded from the college database.`);
      nav("/student");
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail) || "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-start gap-3 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900" data-testid="reg-student-notice">
        <ShieldCheck className="h-5 w-5 mt-0.5 shrink-0" />
        <p>
          Student registration is restricted to the <strong>official college eligibility list</strong>.
          Enter the email registered with the college. Your name, USN, branch and academic
          details will be filled automatically. If your email is not found, contact the Placement Officer.
        </p>
      </div>
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <Label>College-registered Email</Label>
          <Input required type="email" value={f.email} onChange={set("email")} placeholder="you@gmail.com" data-testid="reg-email" />
        </div>
        <div>
          <Label>Password</Label>
          <Input required type="password" value={f.password} onChange={set("password")} data-testid="reg-password" />
        </div>
        <div>
          <Label>Confirm Password</Label>
          <Input required type="password" value={f.confirm} onChange={set("confirm")} data-testid="reg-confirm" />
        </div>
        <Button disabled={busy} data-testid="reg-submit-student">
          {busy ? "Verifying…" : "Activate Student Account"}
        </Button>
      </form>
    </div>
  );
}

function AlumniForm() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", graduation_year: 2020, current_company: "", current_position: "", email: "", phone: "", linkedin: "", password: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/auth/register/alumni", { ...f, graduation_year: Number(f.graduation_year) });
      login(data.access_token, data.user);
      toast.success("Registered! Welcome, alum.");
      nav("/alumni");
    } catch (err) { toast.error(formatApiError(err.response?.data?.detail) || "Failed"); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="grid md:grid-cols-2 gap-4 mt-6">
      <F label="Full Name" v={f.name} on={set("name")} tid="reg-alum-name" />
      <F label="Graduation Year" type="number" v={f.graduation_year} on={set("graduation_year")} tid="reg-alum-year" />
      <F label="Current Company" v={f.current_company} on={set("current_company")} tid="reg-alum-company" />
      <F label="Current Position" v={f.current_position} on={set("current_position")} tid="reg-alum-position" />
      <F label="Email" type="email" v={f.email} on={set("email")} tid="reg-alum-email" />
      <F label="Phone" v={f.phone} on={set("phone")} tid="reg-alum-phone" />
      <F label="LinkedIn" v={f.linkedin} on={set("linkedin")} tid="reg-alum-linkedin" />
      <F label="Password" type="password" v={f.password} on={set("password")} tid="reg-alum-password" />
      <Button className="md:col-span-2" disabled={busy} data-testid="reg-submit-alumni">
        {busy ? "Creating…" : "Create Alumni Account"}
      </Button>
    </form>
  );
}

function F({ label, v, on, type = "text", tid }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input required type={type} value={v} onChange={on} data-testid={tid} />
    </div>
  );
}
