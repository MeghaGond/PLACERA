import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AlumniProfile() {
  const { user, refresh } = useAuth();
  const [f, setF] = useState({});
  useEffect(() => { if (user) setF({ ...user }); }, [user]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    try {
      await api.patch("/users/me/alumni", {
        name: f.name, current_company: f.current_company, current_position: f.current_position,
        phone: f.phone, linkedin: f.linkedin,
      });
      await refresh();
      toast.success("Profile updated");
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div data-testid="alumni-profile">
      <div className="label-eyebrow">Profile</div>
      <h1 className="font-display font-bold text-3xl mt-1">Alumni details</h1>

      <div className="card-elite p-6 mt-6 max-w-2xl grid md:grid-cols-2 gap-4">
        <F label="Name" v={f.name || ""} on={set("name")} />
        <F label="Graduation Year" v={f.graduation_year || ""} on={() => {}} disabled />
        <F label="Current Company" v={f.current_company || ""} on={set("current_company")} />
        <F label="Position" v={f.current_position || ""} on={set("current_position")} />
        <F label="Phone" v={f.phone || ""} on={set("phone")} />
        <F label="LinkedIn" v={f.linkedin || ""} on={set("linkedin")} />
        <Button className="md:col-span-2" onClick={save} data-testid="alum-pf-save">Save</Button>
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
