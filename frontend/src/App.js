import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";

import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";

import StudentDashboard from "@/pages/StudentDashboard";
import StudentProfile from "@/pages/StudentProfile";
import Jobs from "@/pages/Jobs";
import JobDetails from "@/pages/JobDetails";
import Applications from "@/pages/Applications";
import Referrals from "@/pages/Referrals";
import PlacementDrives from "@/pages/PlacementDrives";
import Attendance from "@/pages/Attendance";
import SkillGap from "@/pages/SkillGap";

import AlumniDashboard from "@/pages/AlumniDashboard";
import AlumniJobs from "@/pages/AlumniJobs";
import AlumniReferrals from "@/pages/AlumniReferrals";
import AlumniProfile from "@/pages/AlumniProfile";

import AdminDashboard from "@/pages/AdminDashboard";
import ManageStudents from "@/pages/ManageStudents";
import ManageAlumni from "@/pages/ManageAlumni";
import ApproveJobs from "@/pages/ApproveJobs";
import AdminDrives from "@/pages/AdminDrives";
import AdminAttendance from "@/pages/AdminAttendance";
import Analytics from "@/pages/Analytics";
import Reports from "@/pages/Reports";

function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen grid place-items-center">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  const to = user.role === "student" ? "/student" : user.role === "alumni" ? "/alumni" : "/admin";
  return <Navigate to={to} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster richColors position="top-right" />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<RoleRedirect />} />

          {/* Student */}
          <Route element={<ProtectedRoute allow={["student"]}><Layout /></ProtectedRoute>}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/profile" element={<StudentProfile />} />
            <Route path="/student/jobs" element={<Jobs />} />
            <Route path="/student/jobs/:id" element={<JobDetails />} />
            <Route path="/student/applications" element={<Applications />} />
            <Route path="/student/referrals" element={<Referrals />} />
            <Route path="/student/drives" element={<PlacementDrives />} />
            <Route path="/student/attendance" element={<Attendance />} />
            <Route path="/student/skill-gap" element={<SkillGap />} />
          </Route>

          {/* Alumni */}
          <Route element={<ProtectedRoute allow={["alumni"]}><Layout /></ProtectedRoute>}>
            <Route path="/alumni" element={<AlumniDashboard />} />
            <Route path="/alumni/jobs" element={<AlumniJobs />} />
            <Route path="/alumni/referrals" element={<AlumniReferrals />} />
            <Route path="/alumni/drives" element={<PlacementDrives />} />
            <Route path="/alumni/profile" element={<AlumniProfile />} />
          </Route>

          {/* Admin */}
          <Route element={<ProtectedRoute allow={["admin"]}><Layout /></ProtectedRoute>}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/students" element={<ManageStudents />} />
            <Route path="/admin/alumni" element={<ManageAlumni />} />
            <Route path="/admin/jobs" element={<ApproveJobs />} />
            <Route path="/admin/drives" element={<AdminDrives />} />
            <Route path="/admin/attendance" element={<AdminAttendance />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="/admin/reports" element={<Reports />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
