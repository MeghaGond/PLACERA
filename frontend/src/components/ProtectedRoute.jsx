import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute({ allow, children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allow && !allow.includes(user.role)) {
    const to =
      user.role === "student" ? "/student"
      : user.role === "alumni" ? "/alumni"
      : "/admin";
    return <Navigate to={to} replace />;
  }
  return children;
}
