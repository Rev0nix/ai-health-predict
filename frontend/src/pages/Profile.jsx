import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Lock, Mail, Save, Shield, Trash2, User, UserCheck } from "lucide-react";
import { userApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import { extractApiError } from "../utils/formatters";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    age: user?.age || "",
    gender: user?.gender || "",
    consent_given: user?.consent_given ?? true,
  });
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await userApi.updateProfile({
        full_name: profile.full_name,
        age: profile.age ? Number(profile.age) : null,
        gender: profile.gender || null,
        consent_given: profile.consent_given,
      });
      setUser(data);
      addToast("Profile settings updated.", "success");
    } catch (err) {
      addToast(extractApiError(err, "Failed to update profile."), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await userApi.changePassword(passwords);
      setPasswords({ current_password: "", new_password: "" });
      addToast("Password changed successfully.", "success");
    } catch (err) {
      addToast(extractApiError(err, "Password update failed."), "error");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      !window.confirm(
        "Permanently delete your account and all health assessments, history, and chat messages? This cannot be undone."
      )
    ) {
      return;
    }
    try {
      await userApi.deleteAccount();
      logout();
      addToast("Your account and health records have been deleted.", "info");
      navigate("/");
    } catch (err) {
      addToast(extractApiError(err, "Account deletion failed."), "error");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          User Profile & Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage personal account details, security credentials, privacy
          consent, and account deletion.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="medical-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <UserCheck className="h-4 w-4 text-teal-600" />
            Personal Information
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-800">
              Full Name
            </label>
            <div className="input-wrapper">
              <User className="input-icon" />
              <input
                type="text"
                required
                value={profile.full_name}
                onChange={(e) =>
                  setProfile({ ...profile, full_name: e.target.value })
                }
                placeholder="Your full name"
                className="input-field input-field-icon"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-800">
              Email Address
            </label>
            <div className="input-wrapper">
              <Mail className="input-icon" />
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="input-field input-field-icon bg-slate-50 text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Age
              </label>
              <input
                type="number"
                min={13}
                max={120}
                value={profile.age}
                onChange={(e) =>
                  setProfile({ ...profile, age: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Gender
              </label>
              <select
                value={profile.gender}
                onChange={(e) =>
                  setProfile({ ...profile, gender: e.target.value })
                }
                className="input-field"
              >
                <option value="">Unspecified</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="non-binary">Non-binary</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-ice-50/70 p-3 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={profile.consent_given}
              onChange={(e) =>
                setProfile({ ...profile, consent_given: e.target.checked })
              }
              className="mt-0.5 rounded border-slate-300 text-teal-600"
            />
            <span>
              Allow saving submitted health assessments to my personal SQLite
              history.
            </span>
          </label>

          <button type="submit" disabled={savingProfile} className="btn-primary">
            <Save className="h-4 w-4" />
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="medical-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <KeyRound className="h-4 w-4 text-teal-600" />
            Change Password
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-800">
              Current Password
            </label>
            <div className="input-wrapper">
              <Lock className="input-icon" />
              <input
                type="password"
                required
                value={passwords.current_password}
                onChange={(e) =>
                  setPasswords({ ...passwords, current_password: e.target.value })
                }
                placeholder="Current password"
                className="input-field input-field-icon"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-800">
              New Password (min. 8 characters)
            </label>
            <div className="input-wrapper">
              <Lock className="input-icon" />
              <input
                type="password"
                required
                minLength={8}
                value={passwords.new_password}
                onChange={(e) =>
                  setPasswords({ ...passwords, new_password: e.target.value })
                }
                placeholder="New password"
                className="input-field input-field-icon"
              />
            </div>
          </div>

          <button type="submit" disabled={savingPwd} className="btn-secondary">
            Update Password
          </button>
        </form>
      </div>

      {/* Privacy & Danger Zone */}
      <div className="medical-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
          <Shield className="h-4 w-4 text-teal-600" />
          Privacy & Account Controls
        </div>
        <p className="text-xs leading-relaxed text-slate-600">
          Your passwords are hashed with bcrypt and never stored in plain text.
          Your assessments and chat logs are scoped strictly to your account ID.
          Deleting your account permanently removes all linked records.
        </p>
        <button
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
        >
          <Trash2 className="h-4 w-4" />
          Delete Account & All Health Data
        </button>
      </div>
    </div>
  );
}
