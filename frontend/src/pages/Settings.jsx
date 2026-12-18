import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { API_BASE as API } from "../config/api";
const SETTINGS_KEY = "ahara_settings";
import { Bell, Globe, ShieldAlert } from 'lucide-react';

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-5 py-5">
      <div>
        <p className="font-semibold">{label}</p>
        <p className="text-sm text-[#5b7064] mt-1">{description}</p>
      </div>
      <button aria-label={label} role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={'w-14 h-8 shrink-0 rounded-full p-1 transition-colors ' + (checked ? 'bg-[#133828]' : 'bg-stone-300')}>
        <span className={'block size-6 rounded-full bg-white shadow transition-transform ' + (checked ? 'translate-x-6' : '')} />
      </button>
    </div>
  );
}

function readSettings() {
  const defaults = { emailNotifications: true, pushNotifications: false, language: 'English', region: 'India', activityVisible: true };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return defaults;
  }
}

export default function Settings() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState(readSettings);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const persistSettings = (nextSettings) => {
    setSettings(nextSettings);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings));
    setError("");
  };

  const updateField = (key, value) => {
    persistSettings({ ...settings, [key]: value });
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm("Are you sure you want to permanently delete your account?");
    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(`${API}/auth/account`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Could not delete account.");
      }

      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem(SETTINGS_KEY);
      navigate("/auth", { replace: true });
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete account.");
    } finally {
      setDeleting(false);
    }
  };


  return (
    <>
      <h1 className="font-editorial text-4xl sm:text-5xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-2 mb-8 text-[#5b7064]">Your preferences are saved automatically in this browser.</p>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="panel p-6 sm:p-8">
          <h2 className="font-editorial flex items-center gap-3 text-2xl font-semibold mb-2"><Bell color="#d97736" /> Notifications</h2>
          <ToggleRow label="Email notifications" description="Recipe alerts and account updates by email."
            checked={settings.emailNotifications} onChange={value => updateField('emailNotifications', value)} />
          <div className="border-t border-[#e5ddd0]" />
          <ToggleRow label="Push notifications" description="Updates and reminders in the app."
            checked={settings.pushNotifications} onChange={value => updateField('pushNotifications', value)} />
        </section>
        <section className="panel p-6 sm:p-8">
          <h2 className="font-editorial flex items-center gap-3 text-2xl font-semibold mb-7"><Globe color="#d97736" /> Region</h2>
          <label className="grid gap-3 font-semibold">Country or region
            <select className="p-3 rounded-xl border border-[#ded8cd] bg-[#f9f6f0] text-base" value={settings.region}
              onChange={event => updateField('region', event.target.value)}>
              <option>India</option><option>US</option><option>UK</option><option>Australia</option>
            </select>
          </label>
        </section>
        <section className="panel p-6 sm:p-8 lg:col-span-2">
          <div className="flex flex-wrap gap-5 items-center justify-between">
            <div>
              <h2 className="font-editorial text-2xl flex items-center gap-3 font-semibold"><ShieldAlert color="#a63226" /> Delete account</h2>
              <p className="mt-2 text-sm text-[#5b7064]">This permanently deletes your account and profile data.</p>
            </div>
            <button className="pill danger" onClick={handleDeleteAccount} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete account'}</button>
          </div>
          {error && <p role="alert" className="mt-4 text-red-800">{error}</p>}
        </section>
      </div>
    </>
  );
}
