import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, MapPin, Briefcase, LineChart, ShieldCheck } from "lucide-react";

const HERO = "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODR8MHwxfHNlYXJjaHwyfHxjb2xsZWdlJTIwc3R1ZGVudHMlMjBzdHVkeWluZyUyMHRlY2h8ZW58MHx8fHwxNzg1NTIyNzM1fDA&ixlib=rb-4.1.0&q=85";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background" data-testid="landing-page">
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="font-display font-black text-2xl tracking-tight">
            PLACERA<span className="text-primary">.</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login"><Button variant="ghost" data-testid="header-login-btn">Login</Button></Link>
            <Link to="/register"><Button data-testid="header-register-btn">Get Started <ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
          </div>
        </div>
      </header>

      <section className="gradient-mesh">
        <div className="max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Smart Placement Management
            </div>
            <h1 className="font-display font-black tracking-tight text-4xl sm:text-5xl lg:text-6xl mt-6">
              Where <span className="text-primary">career</span> meets
              <br /> <span className="text-accent">campus</span> intelligence.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
              PLACERA is Canara Engineering College's next-gen placement portal — connecting
              students, alumni, and placement officers with a single, secure, geo-aware platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register"><Button size="lg" data-testid="hero-register-btn">Register Now <ArrowRight className="h-4 w-4 ml-2" /></Button></Link>
              <Link to="/login"><Button size="lg" variant="outline" data-testid="hero-login-btn">Sign in</Button></Link>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-6 max-w-md">
              <Stat label="Students" value="60+" />
              <Stat label="Alumni" value="10" />
              <Stat label="Drives" value="Live" />
            </div>
          </div>

          <div className="relative">
            <img src={HERO} alt="Students" className="rounded-2xl object-cover w-full h-[520px] border border-border shadow-2xl" />
            <div className="absolute -bottom-6 -left-6 bg-white border border-border rounded-xl px-5 py-4 shadow-xl w-64">
              <div className="label-eyebrow">Placement readiness</div>
              <div className="font-display font-bold text-2xl mt-1">82%</div>
              <div className="h-2 bg-slate-100 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-primary" style={{ width: "82%" }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="label-eyebrow">Why PLACERA</div>
        <h2 className="font-display font-bold text-3xl lg:text-4xl mt-2 max-w-2xl tracking-tight">
          One portal. Three roles. Zero paperwork.
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
          {[
            { icon: Briefcase, t: "Job Board", d: "Alumni-posted, admin-approved jobs with smart skill filters." },
            { icon: LineChart, t: "Skill Gap", d: "Compare your skills against job requirements instantly." },
            { icon: MapPin, t: "Geo-fenced Attendance", d: "GPS-based drive attendance — no proxy, no fraud." },
            { icon: ShieldCheck, t: "Role-based Security", d: "JWT + strict RBAC. Students, alumni, admins — separate." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="card-elite p-6">
              <Icon className="h-5 w-5 text-primary" />
              <div className="font-display font-bold text-lg mt-4">{t}</div>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8 mt-12">
        <div className="max-w-7xl mx-auto px-6 text-sm text-muted-foreground flex items-center justify-between">
          <div>&copy; {new Date().getFullYear()} PLACERA · Canara Engineering College</div>
          <div className="font-mono text-xs">v1.0</div>
        </div>
      </footer>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="font-display font-black text-3xl">{value}</div>
      <div className="label-eyebrow mt-1">{label}</div>
    </div>
  );
}
