import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../config/api';
import './Dashboard.css';
import KitchenSidebar from '../components/KitchenSidebar';
import { motion as Motion } from 'framer-motion';
import {
  Heart,
  Camera,
  Upload,
  Sparkles,
  Carrot,
  PenLine,
  ArrowRight,
  Check,
  Plus,
  X,
  Menu,

  ScanLine,

} from 'lucide-react';

const VEGETABLES = [
  { id: 'tomato', name: 'Tomato', emoji: '🍅', color: 'bg-red-50 border-red-200 text-red-900' },
  { id: 'spinach', name: 'Spinach', emoji: '🥬', color: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  { id: 'potato', name: 'Potato', emoji: '🫑', color: 'bg-amber-50 border-amber-200 text-amber-900' },
  { id: 'paneer', name: 'Paneer', emoji: '🧄', color: 'bg-stone-50 border-stone-200 text-stone-900' },
  { id: 'onion', name: 'Onion', emoji: '🧅', color: 'bg-purple-50 border-purple-200 text-purple-900' },
  { id: 'carrot', name: 'Carrot', emoji: '🥕', color: 'bg-orange-50 border-orange-200 text-orange-900' },
  { id: 'cabbage', name: 'Cabbage', emoji: '🍄', color: 'bg-amber-50/70 border-stone-300 text-stone-800' },
  { id: 'cauliflower', name: 'Cauliflower', emoji: '🥦', color: 'bg-green-50 border-green-200 text-green-900' },
];


const actionClass = 'inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#133828] px-6 py-3 text-sm font-semibold text-[#F9F6F0] shadow-md transition-all duration-200 hover:bg-[#1B4D38] hover:shadow-lg active:scale-[0.98]';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  useEffect(() => {
    const controller = new AbortController();
    fetch(API_BASE + '/auth/me', {
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
      signal: controller.signal,
    }).then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setUser(data); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const name = user?.full_name?.trim() || user?.email?.split('@')[0] || 'Chef';
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  function openPage(path, restoreState) {
    navigate(path, { state: { restoreState } });
  }
  function handleFileSelect(file) {
    if (!file?.type.startsWith('image/')) return;
    openPage('/upload-image', { files: [{ file, preview: URL.createObjectURL(file) }] });
  }
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive states for the 3 core cards
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const [selectedVeggies, setSelectedVeggies] = useState([]);
  const [manualTags, setManualTags] = useState([]);
  const [manualInput, setManualInput] = useState('');
  const ingredients = [...new Set([...manualTags, ...manualInput.split(',').map(x => x.trim()).filter(Boolean)])];
  const toggleVeggie = (id) => {
    setSelectedVeggies((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddManualTag = (e) => {
    e.preventDefault();

    setManualTags(ingredients);
    setManualInput('');
  };

  const removeManualTag = (tag) => {
    setManualTags((prev) => prev.filter((t) => t !== tag));
  };

  return (
    <div className="aahara-dashboard">
    <div
      className="min-h-screen flex bg-[#F9F6F0] text-[#1C2A22] selection:bg-[#1B4D38] selection:text-[#F9F6F0]"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif" }}
    >
      {/* Load Google Fonts for editorial typography */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .font-editorial {
          font-family: 'Fraunces', Georgia, serif;
        }
        @keyframes scanLine {
          0% { top: 6%; opacity: 0.9; }
          50% { top: 88%; opacity: 1; }
          100% { top: 6%; opacity: 0.9; }
        }
        .animate-scanline {
          animation: scanLine 2.4s ease-in-out infinite;
        }
      `}</style>

      <KitchenSidebar user={user} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5DDD0] bg-[#F9F6F0]/85 px-5 py-4 backdrop-blur-md sm:px-8 lg:px-12">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-[#DDD3C3] bg-white p-2 text-[#133828] shadow-sm hover:bg-[#F2EDE4] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/wishlist")} className="hidden sm:flex items-center gap-2 rounded-full border border-[#E0D8C9] bg-white px-4 py-1.5 text-xs text-[#4C6155] shadow-sm">
              <Heart className="h-3.5 w-3.5 text-[#7A8F82]" />
              <span>Saved recipes</span>
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 rounded-full border border-[#E0D8C9] bg-white py-1 pl-1 pr-3 text-xs font-medium text-[#133828] shadow-sm hover:border-[#1B4D38]/40 transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#133828] text-[11px] font-semibold text-[#F9F6F0]">
                {initials}
              </span>
              <span className="hidden sm:inline truncate max-w-40">{name}</span>
            </button>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div className="mx-auto max-w-6xl">
                <Motion.div
                  key="dashboard"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="space-y-9"
                >
                  {/* 1. Welcome Section */}
                  <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                    <div className="max-w-2xl space-y-2.5">
                      <Motion.p
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 }}
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D97736]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#D97736]" />
                        Welcome back, {name}
                      </Motion.p>
                      <h1 className="font-editorial text-4xl font-semibold leading-[1.08] tracking-tight text-[#133828] sm:text-5xl lg:text-[54px]">
                        What’s in your Kitchen?
                      </h1>
                      <p className="text-base text-[#52655A] sm:text-lg">
                        Choose how you'd like to add your ingredients and we'll find the perfect recipe.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-medium text-[#5B7064] bg-[#EFE9DD] border border-[#E2D9C8] rounded-full px-4 py-2 self-start md:self-auto">
                      <Sparkles className="h-3.5 w-3.5 text-[#D97736]" />
                      <span>3 quick ways to cook smarter today</span>
                    </div>
                  </section>

                  {/* 2. Three Main Interactive Cards (Asymmetric Bento Layout) */}
                  <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* HERO CARD: Upload Image — AI Powered (Spans 7 columns on desktop) */}
                    <Motion.div
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.25 }}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#1B4D38]/15 bg-white shadow-[0_12px_40px_-18px_rgba(19,56,40,0.18)] lg:col-span-7"
                    >
                      {/* Top Accent & Header */}
                      <div className="p-6 pb-4 sm:p-8 sm:pb-5">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F0EA] px-3.5 py-1 text-xs font-semibold text-[#133828]">
                            <Sparkles className="h-3.5 w-3.5 text-[#D97736]" />
                            AI Powered
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52655A]">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            Vision Model Ready
                          </span>
                        </div>

                        <h2 className="font-editorial text-2xl font-semibold text-[#133828] sm:text-3xl">
                          Upload Image
                        </h2>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#52655A]">
                          Take a photo or upload an image of your countertop ingredients. Our AI automatically detects each item and builds tailored recipes in seconds.
                        </p>
                      </div>

                      {/* Image upload */}
                      <div className="px-6 pb-6 sm:px-8 sm:pb-8 flex-1 flex flex-col justify-between gap-5">
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                            handleFileSelect(e.dataTransfer.files?.[0]);
                          }}

                          role="button" tabIndex={0}
                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
                          onClick={() => fileInputRef.current?.click()}
                          className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
                            isDragging
                              ? 'border-[#D97736] bg-[#FDF4ED]'
                              : 'border-[#C9D8CF] bg-[#F5F2EB] hover:border-[#1B4D38]'
                          }`}
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFileSelect(e.target.files?.[0])}
                          />

                          <div className="relative h-60 sm:h-72 w-full overflow-hidden">
                            <img
                              src={
                                'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80'
                              }
                              alt="Fresh kitchen ingredients ready for AI scanning"
                              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                            />
                            {/* Dark gradient scrim for legibility */}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0D261B]/80 via-[#0D261B]/15 to-transparent" />


                            <div className="animate-scanline pointer-events-none absolute inset-x-0 h-0.5 bg-white/70" />
                            {/* Bottom Overlay Prompt */}
                            <div className="absolute inset-x-0 bottom-0 flex flex-col sm:flex-row sm:items-end justify-between gap-3 p-4 sm:p-5">
                              <div className="flex items-center gap-3 text-white">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md border border-white/25">
                                  <ScanLine className="h-5 w-5 text-[#E9A16B]" />
                                </div>
                                <div>
                                  <p className="text-sm font-semibold">
                                    Drop photo here or click to upload
                                  </p>
                                  <p className="text-[11px] text-[#D3E2D9]">
                                    Supports JPG, PNG, HEIC · Instant recognition
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button type="button" className={actionClass} onClick={() => fileInputRef.current?.click()}>
                            <Upload className="h-4 w-4 text-[#E9A16B]" />
                            Drop Photo
                          </button>
                          <button type="button" className={actionClass} onClick={() => navigate('/upload-image', { state: { openCamera: true } })}>
                            <Camera className="h-4 w-4 text-[#E9A16B]" />
                            Camera
                          </button>
                        </div>
                      </div>
                    </Motion.div>

                    {/* RIGHT COLUMN: Stacked Visual Pick & Manual Entry (5 columns) */}
                    <div className="flex flex-col gap-6 lg:col-span-5">
                      {/* CARD 2: Select Vegetables — Visual Pick */}
                      <Motion.div
                        whileHover={{ y: -3 }}
                        transition={{ duration: 0.25 }}
                        className="flex flex-1 flex-col justify-between rounded-[28px] border border-[#E5DDD0] bg-white p-6 shadow-[0_10px_30px_-18px_rgba(19,56,40,0.15)] sm:p-7"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF0E6] px-3 py-1 text-xs font-semibold text-[#B45920]">
                              <Carrot className="h-3.5 w-3.5" />
                              Visual Pick
                            </span>
                            <span className="text-xs font-medium text-[#64786D]">
                              {selectedVeggies.length} selected
                            </span>
                          </div>

                          <h2 className="font-editorial text-2xl font-semibold text-[#133828]">
                            Select Vegetables
                          </h2>
                          <p className="mt-1.5 text-sm text-[#52655A]">
                            Browse our visual collection and tap the vegetables currently in your kitchen.
                          </p>

                          {/* Interactive Vegetable Chips */}
                          <div className="mt-4 flex flex-wrap gap-2">
                            {VEGETABLES.map((veg) => {
                              const active = selectedVeggies.includes(veg.id);
                              return (
                                <button
                                  key={veg.id}
                                  onClick={() => toggleVeggie(veg.id)}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                                    active
                                      ? 'border-[#133828] bg-[#133828] text-[#F9F6F0] shadow-sm'
                                      : `${veg.color} hover:border-[#1B4D38]/40`
                                  }`}
                                >
                                  <span>{veg.emoji}</span>
                                  <span>{veg.name}</span>
                                  {active && <Check className="h-3 w-3 text-[#E9A16B]" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[#EFE9DD] flex items-center justify-between">
                          <button
                            onClick={() => openPage('/select-vegetables', { selected: selectedVeggies })}
                            className={actionClass}
                          >
                            Browse All Ingredients
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </Motion.div>

                      {/* CARD 3: Manual Entry — Quick Entry */}
                      <Motion.div
                        whileHover={{ y: -3 }}
                        transition={{ duration: 0.25 }}
                        className="flex flex-1 flex-col justify-between rounded-[28px] border border-[#E5DDD0] bg-[#F2EDE4]/70 p-6 shadow-[0_10px_30px_-18px_rgba(19,56,40,0.12)] sm:p-7"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#475C51] border border-[#DDD3C3]">
                              <PenLine className="h-3.5 w-3.5 text-[#D97736]" />
                              Quick Entry
                            </span>
                          </div>

                          <h2 className="font-editorial text-2xl font-semibold text-[#133828]">
                            Manual Entry
                          </h2>
                          <p className="mt-1.5 text-sm text-[#52655A]">
                            Already know what you have? Type ingredients directly for instant suggestions.
                          </p>

                          {/* Interactive Manual Input */}
                          <form onSubmit={handleAddManualTag} className="mt-4 flex gap-2">
                            <input
                              type="text"
                              value={manualInput}
                              onChange={(e) => setManualInput(e.target.value)}
                              placeholder="e.g., Paneer, Ginger, Mint..."
                              className="flex-1 rounded-xl border border-[#D8CEBE] bg-white px-3.5 py-2.5 text-sm text-[#133828] placeholder-[#8C9E93] focus:border-[#1B4D38] focus:outline-none focus:ring-2 focus:ring-[#1B4D38]/15"
                            />
                            <button
                              type="submit"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D97736] text-white shadow-sm hover:bg-[#C26528] transition-colors"
                              aria-label="Add ingredient"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </form>

                          {/* Added Ingredient Tags */}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {manualTags.map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-1 rounded-full border border-[#D8CEBE] bg-white px-3 py-1 text-xs font-medium text-[#133828]"
                              >
                                {tag}
                                <button
                                  onClick={() => removeManualTag(tag)}
                                  className="text-[#8C9E93] hover:text-red-600 transition-colors"
                                  aria-label={`Remove ${tag}`}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[#E2D9C8] flex items-center justify-between">
                          <button
                            onClick={() => openPage('/manual-entry', { ingredients })}
                            className={actionClass}
                          >
                            Find Recipes
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </Motion.div>
                    </div>
                  </section>
                </Motion.div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-[#E5DDD0] bg-[#F4EFE6] px-5 py-5 text-center text-xs text-[#5B7064] sm:px-8 lg:px-12">
          © 2026 Aahara.AI · Developed by Vara Prasad · Visakhapatnam
        </footer>
      </div>
    </div>
    </div>
  );
}
