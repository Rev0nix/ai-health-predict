import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import ToastContainer from "./components/common/ToastContainer";
import ProtectedRoute from "./routes/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import HealthAssessment from "./pages/HealthAssessment";
import Predictions from "./pages/Predictions";
import BMI from "./pages/BMI";
import History from "./pages/History";
import Assistant from "./pages/Assistant";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/bmi-preview"
              element={
                <div className="min-h-screen bg-ice-50 p-6 sm:p-10 max-w-5xl mx-auto">
                  <BMI />
                </div>
              }
            />

            {/* Authenticated User Workspace */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/assessment" element={<HealthAssessment />} />
                <Route path="/predictions" element={<Predictions />} />
                <Route path="/bmi" element={<BMI />} />
                <Route path="/history" element={<History />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
            </Route>

            {/* Administrator Console */}
            <Route element={<ProtectedRoute adminOnly />}>
              <Route element={<AppLayout />}>
                <Route path="/admin" element={<Admin />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
