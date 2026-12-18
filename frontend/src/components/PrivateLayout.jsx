import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, Menu } from 'lucide-react';
import KitchenSidebar from './KitchenSidebar';
import '../pages/Dashboard.css';

function readProfile() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

export default function PrivateLayout() {
  const [user, setUser] = useState(readProfile);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const name = user?.full_name?.trim() || user?.email?.split('@')[0] || 'Chef';
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return (
    <div className="aahara-dashboard account-pages">
      <style>{"@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');"}</style>
      <div className="flex min-h-screen bg-[#F9F6F0]">
        <KitchenSidebar user={user} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[#e5ddd0] bg-[#f9f6f0]/95 px-4 py-4 backdrop-blur-md sm:px-8 lg:px-12">
            <button aria-label="Open menu" onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2"><Menu /></button>
            <Link to="/dashboard" className="flex items-center gap-2 font-semibold text-sm text-[#133828]">
              <ArrowLeft size={16} /> Back to Dashboard
            </Link>
            <Link to="/profile" aria-label="My profile" className="ml-auto flex items-center gap-2 rounded-full border border-[#e5ddd0] bg-white p-1 sm:pr-4 shadow-sm text-[#133828]">
              <span className="grid place-items-center rounded-full bg-[#133828] text-white text-xs font-semibold size-8">{initials}</span>
              <span className="hidden sm:inline truncate max-w-48 text-xs font-semibold">{name}</span>
            </Link>
          </header>
          <main className="max-w-6xl mx-auto px-5 py-8 sm:px-8 lg:p-12">
            <Outlet context={setUser} />
          </main>
        </div>
      </div>
    </div>
  );
}
