import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Heart, History, User, Settings, LogOut, X, ChevronLeft, ChevronRight } from 'lucide-react';
import brandLogo from '../assets/splash-logo.png';
import { motion as Motion, AnimatePresence } from 'framer-motion';
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'history', label: 'History', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function KitchenSidebar({ user, mobileMenuOpen, setMobileMenuOpen }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const name = user?.full_name?.trim() || user?.email?.split('@')[0] || 'Chef';
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/auth', { replace: true });
  }
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  return (
    <>
      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-[#0D2218]/60 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar (Desktop collapsible + Mobile drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col overflow-y-auto bg-[#133828] text-[#F2EDE4] transition-all duration-300 ease-out lg:sticky lg:h-screen shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full'
        } ${sidebarCollapsed ? 'lg:w-[88px]' : 'lg:w-[272px]'}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between bg-[#133828] px-6 py-7">
          <div className="flex items-center gap-2 font-editorial text-xl sm:text-2xl font-bold text-[#F9F6F0]">
            <img src={brandLogo} alt={sidebarCollapsed && !mobileMenuOpen ? "Aahara.Ai" : ""}
              className="h-[1em] w-[1em] shrink-0 object-contain invert mix-blend-screen" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span>Aahara.Ai</span>}
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-[#F9F6F0] hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 px-3 py-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === '/' + item.id;
            return (
              <button
                key={item.id}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                onClick={() => {
                  navigate('/' + item.id);
                  setMobileMenuOpen(false);
                }}
                className={`group relative flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#F9F6F0] text-[#133828] shadow-sm'
                    : 'text-[#C8DBD0] hover:bg-white/10 hover:text-white'
                } ${sidebarCollapsed && !mobileMenuOpen ? 'justify-center px-0' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon
                  className={`h-[19px] w-[19px] shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                    isActive ? 'text-[#133828]' : 'text-[#9CBBA9] group-hover:text-white'
                  }`}
                />
                {(!sidebarCollapsed || mobileMenuOpen) && <span>{item.label}</span>}
                {isActive && (!sidebarCollapsed || mobileMenuOpen) && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#D97736]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Collapse Toggle (Desktop only) */}
        <div className="hidden lg:flex px-4 py-2 justify-end">
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="flex items-center gap-2 rounded-lg p-2 text-xs text-[#9CBBA9] hover:bg-white/10 hover:text-white transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* User Profile & Logout */}
        <div className="border-t border-white/10 p-4 space-y-3">
          <div
            className={`flex items-center gap-3 rounded-xl bg-white/5 p-2.5 ${
              sidebarCollapsed && !mobileMenuOpen ? 'justify-center' : ''
            }`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#245A42] text-sm font-semibold text-[#F9F6F0] border border-[#E9A16B]/40">
              {initials}
            </div>
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{name}</p>
                <p className="truncate text-[11px] text-[#A8C3B4]">{user?.email}</p>
              </div>
            )}
          </div>
          <button
            aria-label="Logout" onClick={logout}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#E8C6B0] hover:bg-[#D97736]/20 hover:text-white transition-colors ${
              sidebarCollapsed && !mobileMenuOpen ? 'justify-center px-0' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
