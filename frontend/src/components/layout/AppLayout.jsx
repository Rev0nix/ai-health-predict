import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bot,
  Calculator,
  ClipboardPlus,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { isPreviewMode, setPreviewMode, systemApi } from "../../services/api";
import Logo from "../common/Logo";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/assessment", label: "Health Assessment", icon: ClipboardPlus },
  { to: "/predictions", label: "Disease Risk AI", icon: Stethoscope },
  { to: "/bmi", label: "BMI Calculator", icon: Calculator },
  { to: "/history", label: "Health History", icon: History },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
  { to: "/profile", label: "Profile & Settings", icon: UserCircle },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items =
    user?.role === "admin"
      ? [...NAV_ITEMS, { to: "/admin", label: "Admin Console", icon: ShieldCheck }]
      : NAV_ITEMS;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const renderLinks = (onClickItem) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onClickItem}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? "bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-800 border border-teal-200/70 shadow-sm"
                : "text-slate-600 hover:bg-ice-50 hover:text-navy-900"
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-ice-50 text-navy-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 bg-white">
        <div className="flex h-16 items-center px-5 border-b border-slate-100">
          <NavLink to="/dashboard">
            <Logo />
          </NavLink>
        </div>

        {renderLinks(undefined)}

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-ice-50 px-3 py-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
              {(user?.full_name || "U").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-navy-900">
                {user?.full_name}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {user?.role === "admin" ? "Administrator" : "Member"}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-navy-900/40 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 26, stiffness: 280 }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-2xl"
            >
              <div className="flex h-16 items-center justify-between px-5 border-b border-slate-100">
                <Logo />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderLinks(() => setMobileOpen(false))}
              <div className="border-t border-slate-100 p-4">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-navy-800 hover:bg-ice-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <Activity className="h-3.5 w-3.5 text-teal-600" />
              <span>Preventive Wellness Screening Workspace</span>
              {isPreviewMode() && (
                <button
                  onClick={async () => {
                    try {
                      await systemApi.health();
                      setPreviewMode(false);
                      window.location.reload();
                    } catch {
                      /* stay in preview */
                    }
                  }}
                  title="Running in Static Browser Preview Mode because FastAPI backend is not reachable. Click to retry FastAPI connection."
                  className="ml-2 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Static Preview Mode · Retry FastAPI
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/assessment"
              className="btn-primary !py-2 !px-3.5 !text-xs"
            >
              <ClipboardPlus className="h-3.5 w-3.5" />
              New Assessment
            </NavLink>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
