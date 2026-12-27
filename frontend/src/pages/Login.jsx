import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { LogIn } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/auth/login", { email, password, role });
      login(data.access_token, data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate(role === "student" ? "/student" : role === "alumni" ? "/alumni" : "/admin");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Login failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 gradient-mesh">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-slate-900 text-white">
        <Link to="/" className="font-display font-black text-3xl tracking-tight">
          PLACERA<span className="text-blue-400">.</span>
        </Link>
        <div>
          <div className="label-eyebrow text-slate-400">Smart Placement Management</div>
          <h2 className="font-display font-bold text-4xl mt-2 tracking-tight leading-tight">
            Your career, powered by data & community.
          </h2>
          <p className="text-slate-300 mt-4 max-w-md leading-relaxed">
            Sign in to access curated jobs, referrals from alumni working at top companies,
            and geo-verified placement drives.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono">Canara Engineering College · est. 2001</div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="label-eyebrow">Sign in</div>
          <h1 className="font-display font-bold text-3xl mt-2">Welcome back</h1>
          <p className="text-sm text-muted-foreground mt-1">Choose your role and enter your credentials.</p>

          <Tabs value={role} onValueChange={setRole} className="mt-6">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="student" data-testid="tab-student">Student</TabsTrigger>
              <TabsTrigger value="alumni" data-testid="tab-alumni">Alumni</TabsTrigger>
              <TabsTrigger value="admin" data-testid="tab-admin" className="font-bold">Admin</TabsTrigger>
            </TabsList>
            <TabsContent value={role}>
              <form onSubmit={submit} className="space-y-4 mt-6">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@canara.edu" data-testid="login-email" />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" data-testid="login-password" />
                </div>
                <Button type="submit" className="w-full" disabled={busy} data-testid="login-submit">
                  {busy ? "Signing in…" : <><LogIn className="h-4 w-4 mr-2" /> Sign in as {role}</>}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          {role !== "admin" && (
            <div className="text-sm text-muted-foreground mt-6 text-center">
              New to PLACERA?{" "}
              <Link to="/register" className="text-primary font-semibold hover:underline" data-testid="go-register">Create an account</Link>
            </div>
          )}
          <div className="text-xs text-muted-foreground mt-4 text-center font-mono">
            Students: use your college-registered email to activate your account
          </div>
        </div>
      </div>
    </div>
  );
}
