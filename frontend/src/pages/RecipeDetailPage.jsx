import brandLogo from '../assets/splash-logo.png';
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Heart,
  History,
  User,
  Settings,
  LogOut,
  Leaf,
  Clock,
  ArrowLeft,
  Sparkles,
  Check,
  Flame,
  Send,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  AlertCircle,
  MessageCircle,
  Timer,
  Utensils,
} from 'lucide-react';

// Navigation items matching existing Aahara.AI dashboard
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'history', label: 'History', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];
import RecipeImage from "../components/RecipeImage";
import { API_BASE } from "../config/api";
import './RecipeDetailPage.css';

const SPICE_LEVELS = [
  { id: 'mild', label: 'Mild', chilis: '🌶️', desc: 'Gentle warmth, family-friendly' },
  { id: 'medium', label: 'Medium', chilis: '🌶️🌶️', desc: 'Balanced aromatic heat' },
  { id: 'spicy', label: 'Spicy', chilis: '🌶️🌶️🌶️', desc: 'Bold & fiery masala kick' },
];

const COOKING_TIMES = [
  { id: 'quick', label: 'Quick', hint: 'Faster', desc: 'Streamlined weeknight method' },
  { id: 'normal', label: 'Normal', hint: 'Standard', desc: 'Classic balanced simmer' },
  { id: 'elaborate', label: 'Elaborate', hint: 'Detailed', desc: 'Slow-roasted depth & smoke' },
];

// Suggested questions for the AI Cooking Assistant
const SUGGESTED_QUESTIONS = [
  'Can I substitute any ingredient?',
  'How can I reduce the spice?',
  'Can I meal prep this recipe?',
];

function formatSteps(result) {
  if (!result || result.error) return [];
  const content = result.instructions || result.recipe_instructions || result.steps || result.message || result;
  const lines = typeof content === 'string' ? content.split(/\n+/).filter(Boolean) : Array.isArray(content) ? content : [content];
  return lines.map((line, index) => {
    const raw = line?.instruction || line?.text || line?.description || line?.step || line;
    const text = typeof raw === 'string' ? raw.replace(/^\s*(?:step\s*)?\d+[.:)]\s+/i, '') : JSON.stringify(line);
    return { step: index + 1, title: line?.title || 'Step ' + (index + 1), duration: line?.duration, text };
  });
}

function toggleItem(setItems, id) {
  setItems(items => items.includes(id) ? items.filter(value => value !== id) : [...items, id]);
}

export default function RecipeDetailPage() {
  const location = useLocation();
  return <RecipeDetail key={location.key} />;
}

function RecipeDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { recipeName } = useParams();

  const recipe = location.state?.recipe || {};
  const detectedIngredients = location.state?.detectedIngredients || [];
  const name = recipe.name || decodeURIComponent(recipeName);
  const recipeIngredients = recipe.ingredients || recipe.matched_ingredients || detectedIngredients;
  const inferredDiet = recipe.is_veg === undefined
    ? "auto"
    : (recipe.is_veg ? "vegetarian" : "non-vegetarian");

  const [instructions, setInstructions] = useState(null);
  const [loadingInstructions, setLoadingInstructions] = useState(false);
  const [prefs, setPrefs] = useState({ spice_level: "medium", cooking_time: "normal" });
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistRecipeId, setWishlistRecipeId] = useState(null);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(null);

  const [messages, setMessages] = useState([{
    role: "assistant",
    text: `Hi! I'm your cooking assistant for ${name}. Ask me anything — substitutions, tips, spice adjustments, or any doubts! 🍳`,
  }]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatScrollRef = useRef(null);
  const hasMountedRef = useRef(false);
  const pendingScrollRef = useRef(0);

  const appendMessage = (msg) => {
    pendingScrollRef.current += 1;
    setMessages((prev) => [...prev, msg]);
  };

  useEffect(() => { window.scrollTo({ top: 0, behavior: "auto" }); }, []);

  useEffect(() => {
    if (!hasMountedRef.current) { hasMountedRef.current = true; return; }
    if (pendingScrollRef.current > 0) {
      pendingScrollRef.current -= 1;
      chatScrollRef.current?.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  useEffect(() => {
    let cancelled = false;
    const loadWishlist = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const res = await fetch(`${API_BASE}/wishlist`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const normalizedName = (name || "").toLowerCase();
        const match = (Array.isArray(data) ? data : []).find((item) => (
          (recipe.id && item.id === recipe.id) ||
          (!recipe.id && item.name && item.name.toLowerCase() === normalizedName)
        ));
        setIsWishlisted(Boolean(match));
        setWishlistRecipeId(match?.id ?? recipe.id ?? null);
      } catch {
        if (!cancelled) {
          setIsWishlisted(false);
          setWishlistRecipeId(null);
        }
      }
    };
    loadWishlist();
    return () => { cancelled = true; };
  }, [recipe.id, name]);

  useEffect(() => {
    const recordHistory = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        const body = recipe.id ? { recipe_id: recipe.id } : { recipe_name: name };
        await fetch(`${API_BASE}/history`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch { /* History is best effort. */ }
    };
    recordHistory();
  }, [recipe.id, name]);

  const toggleWishlist = async () => {
    if (wishlistLoading) return;
    setWishlistLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please login first.");

      if (isWishlisted) {
        const recipeIdToRemove = wishlistRecipeId ?? recipe.id ?? null;
        if (!recipeIdToRemove) {
          throw new Error("Unable to remove this recipe from wishlist right now.");
        }

        const res = await fetch(`${API_BASE}/wishlist/${recipeIdToRemove}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.detail || "Failed");
        }
        setIsWishlisted(false);
        setWishlistRecipeId(null);
      } else {
        const body = recipe.id ? { recipe_id: recipe.id } : { recipe_name: name };
        const res = await fetch(`${API_BASE}/wishlist`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Failed");
        }
        setIsWishlisted(true);
        setWishlistRecipeId(data.id ?? recipe.id ?? null);
      }
    } catch (err) {
      alert(err.message || "Failed to update wishlist");
    }
    finally { setWishlistLoading(false); }
  };

  const fetchInstructions = async () => {
    if (loadingInstructions) return;
    if (cooldownUntil && Date.now() < cooldownUntil) return;
    setLoadingInstructions(true);
    try {
      const token = localStorage.getItem("token");
      const ingredients = recipeIngredients.length ? recipeIngredients : [name];
      const res = await fetch(`${API_BASE}/generate-instructions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients, preferences: { ...prefs, diet: inferredDiet }, recipe_name: name }),
      });
      const data = await res.json();
      if (!res.ok) { if (res.status === 429) setCooldownUntil(Date.now() + 60 * 1000); throw new Error(data.detail || "Failed"); }
      setInstructions(data);
    } catch (err) { setInstructions({ error: err.message }); }
    finally { setLoadingInstructions(false); }
  };

  const sendChat = async (question = chatInput) => {
    const text = question.trim();
    if (!text || chatLoading) return;
    if (cooldownUntil && Date.now() < cooldownUntil) {
      appendMessage({ role: "assistant", text: "Please wait a minute and try again." });
      return;
    }
    setChatInput("");
    appendMessage({ role: "user", text });
    setChatLoading(true);
    try {
      const token = localStorage.getItem("token");
      const messagesPayload = [
        ...messages.slice(-6).map((m) => ({ role: m.role, content: m.text })),
        { role: "user", content: text },
      ];
      const res = await fetch(`${API_BASE}/gemini-chat`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messagesPayload,
          ingredients: recipeIngredients.length ? recipeIngredients : [name],
          recipe_name: name,
          preferences: { ...prefs, diet: inferredDiet },
        }),
      });
      const data = await res.json();
      if (!res.ok) { if (res.status === 429) setCooldownUntil(Date.now() + 60 * 1000); throw new Error("Unavailable"); }
      const reply = data.reply || data.message || "Here's my tip: Prep all ingredients first, cook on medium heat!";
      appendMessage({ role: "assistant", text: typeof reply === "object" ? JSON.stringify(reply) : reply });
    } catch { appendMessage({ role: "assistant", text: "Assistant temporarily unavailable. Please try again." }); }
    finally { setChatLoading(false); }
  };

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState([]);
  const [completedSteps, setCompletedSteps] = useState([]);
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const displayName = user?.full_name?.trim() || user?.email?.split('@')[0] || 'Chef';
  const initials = displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const spiceLevel = prefs.spice_level;
  const cookingTime = prefs.cooking_time;
  const steps = formatSteps(instructions);
  const generationError = instructions?.error;
  const ingredients = (Array.isArray(recipeIngredients) ? recipeIngredients : [recipeIngredients]).map((value, id) => ({
    id, name: value?.name || String(value), qty: value?.quantity || value?.qty
  }));

  useEffect(() => {
    if (!cooldownUntil) return;
    const timer = setTimeout(() => setCooldownUntil(null), Math.max(0, cooldownUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [cooldownUntil]);

  function choosePreference(key, value) {
    if (prefs[key] === value) return;
    setPrefs({ ...prefs, [key]: value });
    setInstructions(null);
    setCompletedSteps([]);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/auth', { replace: true });
  }

  return (
    <div className="aahara-recipe">
    <div
      className="min-h-screen flex bg-[#F9F6F0] text-[#1C2A22] selection:bg-[#133828] selection:text-[#F9F6F0]"
      style={{
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Google Fonts & Keyframes */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .font-editorial { font-family: 'Fraunces', Georgia, serif; }
        @keyframes shimmerBar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmerBar 1.6s ease-in-out infinite;
        }
      `}</style>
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

      {/* Collapsible Forest-Green Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#133828] text-[#F2EDE4] transition-all duration-300 ease-out lg:sticky lg:h-screen shrink-0 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 w-72' : '-translate-x-full'
        } ${sidebarCollapsed ? 'lg:w-[88px]' : 'lg:w-[264px]'}`}
      >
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

        <nav className="flex-1 space-y-1.5 px-3 py-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = (location.state?.returnTo?.path || '/dashboard') === '/' + item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  navigate('/' + item.id);
                  setMobileMenuOpen(false);
                }}
                className={`group flex w-full items-center gap-3.5 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#F9F6F0] text-[#133828] shadow-sm'
                    : 'text-[#C8DBD0] hover:bg-white/10 hover:text-white'
                } ${sidebarCollapsed && !mobileMenuOpen ? 'justify-center px-0' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon
                  className={`h-[19px] w-[19px] shrink-0 ${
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

        <div className="hidden lg:flex px-4 py-2 justify-end">
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="rounded-lg p-2 text-[#9CBBA9] hover:bg-white/10 hover:text-white transition-colors"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <div className="border-t border-white/10 p-4">
          <button
            onClick={logout}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[#E8C6B0] hover:bg-[#D97736]/20 hover:text-white transition-colors ${
              sidebarCollapsed && !mobileMenuOpen ? 'justify-center px-0' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E5DDD0] bg-[#F9F6F0]/90 px-5 py-4 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-[#E5DDD0] bg-white p-2 text-[#133828] shadow-sm hover:bg-[#F2EDE4] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button

              onClick={() => {
                const returnTo = location.state?.returnTo;
                if (returnTo?.path) {
                  navigate(returnTo.path, { replace: true, state: { restoreState: returnTo.state } });
                  return;
                }
                navigate(-1);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#E5DDD0] bg-white px-3.5 py-2 text-xs font-semibold text-[#133828] shadow-sm hover:border-[#133828]/40 hover:bg-[#F4EFE6] transition-all"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Recommendations</span>
              <span className="sm:hidden">Back</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/wishlist")} className="hidden md:flex items-center gap-2 rounded-full border border-[#E5DDD0] bg-white px-4 py-1.5 text-xs text-[#5B7064] shadow-sm">
              <Heart className="h-3.5 w-3.5 text-[#7A8F82]" />
              <span>Saved recipes</span>
            </button>

            {/* User Profile Pill with #2E8B57 Sea Green */}
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 rounded-full border border-[#E5DDD0] bg-white py-1 pl-1 pr-3 text-xs font-semibold shadow-sm hover:border-[#2E8B57]/40 transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E8B57] text-[11px] font-semibold text-white">
                {initials}
              </span>
              <span className="hidden sm:inline truncate max-w-36 text-[#2E8B57]">{displayName}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Recipe Detail Content */}
        <main className="flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          <div className="mx-auto max-w-6xl space-y-8">
            {/* 1. RECIPE OVERVIEW HERO */}
            <Motion.section
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="overflow-hidden rounded-[28px] border border-[#E5DDD0] bg-white shadow-[0_14px_40px_-20px_rgba(19,56,40,0.18)]"
            >
              <div className="relative h-64 sm:h-80 lg:h-[360px] w-full overflow-hidden">

                <RecipeImage name={name} ingredients={recipeIngredients}
                  imageUrl={recipe.image_url} imageFallbackUrl={recipe.image_fallback_url}
                  alt={name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D261B]/85 via-[#0D261B]/25 to-transparent" />

                {/* Top Floating Badges + Wishlist Heart */}
                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5 sm:p-7">
                  {recipe.is_veg != null ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur-md ${
                      recipe.is_veg ? 'bg-[#2E8B57]/95' : 'bg-[#C2410C]/95'
                    }`}
                  >
                    <Leaf className="h-3.5 w-3.5" />
                    {recipe.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
                  </span>
                  ) : <span />}
                  <Motion.button
                    whileTap={{ scale: 0.85 }}
                    whileHover={{ scale: 1.06 }}
                    onClick={toggleWishlist}
                    disabled={wishlistLoading} aria-pressed={isWishlisted} aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#133828] shadow-lg backdrop-blur-md transition-colors hover:bg-white"
                  >
                    <Heart
                      className={`h-5 w-5 transition-colors ${
                        isWishlisted ? 'fill-[#D97736] text-[#D97736]' : 'text-[#133828]'
                      }`}
                    />
                  </Motion.button>
                </div>

                {/* Bottom Title & Quick Meta */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 text-white">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#E5EFE9] mb-2.5">
                    {recipe.cooking_time_minutes && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-md border border-white/20">
                      <Clock className="h-3.5 w-3.5 text-[#E9A16B]" />
                      {recipe.cooking_time_minutes} min
                    </span>
                    )}
                    {recipe.servings && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-md border border-white/20">
                      <Utensils className="h-3.5 w-3.5 text-[#E9A16B]" />
                      {recipe.servings} servings
                    </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur-md border border-white/20">
                      <Sparkles className="h-3.5 w-3.5 text-[#E9A16B]" />
                      AI Recommended
                    </span>
                  </div>
                  <h1 className="font-editorial text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
                    {name}
                  </h1>
                  {recipe.description && (
                  <p className="mt-2 max-w-2xl text-sm text-[#DCE7E0] sm:text-base">
                    {recipe.description}
                  </p>
                  )}
                </div>
              </div>
            </Motion.section>

            {/* 2. INGREDIENTS & PERSONALIZED COOKING PREFERENCES (Side-by-side on desktop) */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Ingredients Checklist Card */}
              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                className="rounded-[26px] border border-[#E5DDD0] bg-white p-6 sm:p-7 shadow-[0_10px_30px_-18px_rgba(19,56,40,0.12)]"
              >
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97736]">
                      Kitchen Prep
                    </p>
                    <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#133828]">
                      Ingredients
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#E5F0EA] px-3 py-1 text-xs font-semibold text-[#133828]">
                    {checkedIngredients.length} / {ingredients.length} ready
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ingredients.map((ing) => {
                    const checked = checkedIngredients.includes(ing.id);
                    return (
                      <button
                        key={ing.id} aria-pressed={checked}
                        onClick={() => toggleItem(setCheckedIngredients, ing.id)}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 ${
                          checked
                            ? 'border-[#2E8B57]/40 bg-[#F2F9F5]'
                            : 'border-[#E5DDD0] bg-[#FAF8F4] hover:border-[#133828]/30'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            checked
                              ? 'border-[#2E8B57] bg-[#2E8B57] text-white'
                              : 'border-[#C9BFAF] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`break-words text-sm font-semibold transition-all ${
                              checked
                                ? 'line-through text-[#5B7064]'
                                : 'text-[#1C2A22]'
                            }`}
                          >
                            {ing.name}
                          </p>
                          <p className="truncate text-[11px] text-[#5B7064]">{ing.qty}</p>
                        </div>
                      </button>
                    );
                  })}
                  {!ingredients.length && <p>Ingredient list unavailable for this recipe.</p>}
                </div>
              </Motion.div>

              {/* Personalized Cooking Preferences Card */}
              <Motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="flex flex-col justify-between rounded-[26px] border border-[#E5DDD0] bg-white p-6 sm:p-7 shadow-[0_10px_30px_-18px_rgba(19,56,40,0.12)] space-y-6"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97736]">
                    Customize Flavor
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#133828]">
                    Cooking Preferences
                  </h2>
                  <p className="mt-1 text-sm text-[#5B7064]">
                    Tune spice heat and pace before generating AI instructions.
                  </p>
                </div>

                {/* Spice Level Segmented Cards */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B7064]">
                    <Flame className="h-3.5 w-3.5 text-[#D97736]" />
                    Spice Level
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {SPICE_LEVELS.map((opt) => {
                      const active = spiceLevel === opt.id;
                      return (
                        <button
                          key={opt.id} disabled={loadingInstructions || !!cooldownUntil} aria-pressed={active}
                          onClick={() => choosePreference('spice_level', opt.id)}
                          className={`rounded-2xl border p-3 text-center transition-all duration-200 ${
                            active
                              ? 'border-[#133828] bg-[#133828] text-white shadow-md'
                              : 'border-[#E5DDD0] bg-[#FAF8F4] text-[#1C2A22] hover:border-[#2E8B57]/60'
                          }`}
                        >
                          <div className="text-base leading-none mb-1.5">{opt.chilis}</div>
                          <div className="text-xs font-semibold">{opt.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cooking Time Segmented Cards */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#5B7064]">
                    <Timer className="h-3.5 w-3.5 text-[#2E8B57]" />
                    Cooking Time
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {COOKING_TIMES.map((opt) => {
                      const active = cookingTime === opt.id;
                      return (
                        <button
                          key={opt.id} disabled={loadingInstructions || !!cooldownUntil} aria-pressed={active}
                          onClick={() => choosePreference('cooking_time', opt.id)}
                          className={`rounded-2xl border p-3 text-center transition-all duration-200 ${
                            active
                              ? 'border-[#2E8B57] bg-[#2E8B57] text-white shadow-md'
                              : 'border-[#E5DDD0] bg-[#FAF8F4] text-[#1C2A22] hover:border-[#2E8B57]/60'
                          }`}
                        >
                          <div className="text-xs font-semibold">{opt.label}</div>
                          <div
                            className={`mt-1 text-[11px] ${
                              active ? 'text-[#E3F3EA]' : 'text-[#5B7064]'
                            }`}
                          >
                            {opt.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Generate CTA */}
                <div className="pt-1 flex flex-col gap-2">
                  <button
                    onClick={fetchInstructions}
                    disabled={loadingInstructions || !!cooldownUntil}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#133828] px-6 py-3.5 text-sm font-semibold text-[#F9F6F0] shadow-md transition-all hover:bg-[#1B4D38] active:scale-[0.98] disabled:opacity-70"
                  >
                    <Sparkles className={`h-4 w-4 text-[#E9A16B] ${loadingInstructions ? 'animate-spin' : ''}`} />
                    {loadingInstructions
                      ? 'Crafting Personalized Steps...'
                      : 'Generate Step-by-Step Instructions'}
                  </button>
                </div>
              </Motion.div>
            </section>

            {/* 3. INSTRUCTIONS (Left) + STICKY AI COOKING ASSISTANT (Right) */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Step-by-Step Instructions Panel */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97736]">
                      Guided Cooking
                    </p>
                    <h2 className="font-editorial text-2xl font-semibold text-[#133828] sm:text-3xl">
                      Step-by-Step Instructions
                    </h2>
                  </div>
                  <span className="rounded-full bg-white border border-[#E5DDD0] px-3.5 py-1 text-xs font-medium text-[#5B7064]">
                    {completedSteps.length} / {steps.length} done
                  </span>
                </div>

                {/* Loading Animation */}
                {loadingInstructions && (
                  <div className="space-y-4">
                    <div className="relative overflow-hidden rounded-2xl border border-[#2E8B57]/30 bg-white p-5 shadow-sm">
                      <div className="flex items-center gap-3 text-sm font-medium text-[#133828]">
                        <Sparkles className="h-4 w-4 text-[#D97736] animate-pulse" />
                        <span>
                          Adapting recipe for <strong>{spiceLevel}</strong> spice &{' '}
                          <strong>{cookingTime}</strong> pace...
                        </span>
                      </div>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DD]">
                        <div className="animate-shimmer h-full w-1/2 rounded-full bg-gradient-to-r from-[#2E8B57] via-[#D97736] to-[#2E8B57]" />
                      </div>
                    </div>
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-24 animate-pulse rounded-2xl border border-[#E5DDD0] bg-white/80"
                      />
                    ))}
                  </div>
                )}

                {/* Error State with Retry */}
                {!loadingInstructions && generationError && (
                  <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      {generationError}
                    </div>
                    <button
                      onClick={fetchInstructions} disabled={!!cooldownUntil}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#133828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B4D38]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry Generation
                    </button>
                  </div>
                )}


                {!loadingInstructions && !generationError && !steps.length && (
                  <p className="rounded-3xl bg-white p-6 text-sm text-[#5B7064]">
                    Choose your preferences and generate instructions to start cooking.
                  </p>
                )}
                {/* Numbered Step Cards */}
                {!loadingInstructions && !generationError && (
                  <div className="space-y-4">
                    {steps.map((item, idx) => {
                      const done = completedSteps.includes(item.step);
                      return (
                        <Motion.div
                          key={`${spiceLevel}-${cookingTime}-${item.step}`}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.06, duration: 0.3 }}
                          role="button" tabIndex={0} aria-pressed={done}
                          onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              toggleItem(setCompletedSteps, item.step);
                            }
                          }}
                          onClick={() => toggleItem(setCompletedSteps, item.step)}
                          className={`group cursor-pointer rounded-3xl border p-5 sm:p-6 transition-all duration-200 shadow-[0_8px_24px_-16px_rgba(19,56,40,0.12)] ${
                            done
                              ? 'border-[#2E8B57]/40 bg-[#F2F9F5]'
                              : 'border-[#E5DDD0] bg-white hover:border-[#133828]/30'
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                                done
                                  ? 'bg-[#2E8B57] text-white'
                                  : 'bg-[#133828] text-[#F9F6F0]'
                              }`}
                            >
                              {done ? <Check className="h-4 w-4" /> : item.step}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3
                                  className={`font-editorial text-lg font-semibold ${
                                    done
                                      ? 'line-through text-[#5B7064]'
                                      : 'text-[#133828]'
                                  }`}
                                >
                                  {item.title}
                                </h3>
                                {item.duration && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#F4EFE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B7064]">
                                  <Clock className="h-3 w-3 text-[#D97736]" />
                                  {item.duration}
                                </span>
                                )}
                              </div>
                              <p
                                className={`mt-2 text-sm leading-relaxed ${
                                  done ? 'text-[#6C8075]' : 'text-[#3A4D42]'
                                }`}
                              >
                                {item.text}
                              </p>
                            </div>
                          </div>
                        </Motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Dedicated Sticky AI Cooking Assistant Panel */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24">
                <div className="flex flex-col overflow-hidden rounded-[28px] border border-[#E5DDD0] bg-white shadow-[0_14px_40px_-20px_rgba(19,56,40,0.18)] h-[540px]">
                  {/* Assistant Header */}
                  <div className="flex items-center justify-between border-b border-[#EFE9DD] bg-[#133828] px-5 py-4 text-white">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2E8B57] text-white shadow-inner">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-editorial text-base font-semibold">
                          AI Cooking Assistant
                        </h3>
                        <p className="flex items-center gap-1.5 text-[11px] text-[#C8DBD0]">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                          Online · Recipe-aware
                        </p>
                      </div>
                    </div>
                    <MessageCircle className="h-4 w-4 text-[#A8C3B4]" />
                  </div>

                  {/* Scrollable Messages */}
                  <div ref={chatScrollRef} role="log" className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FAF8F4]">
                    {messages.map((msg, index) => (
                      <Motion.div
                        key={index}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${
                          msg.role === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                            msg.role === 'user'
                              ? 'bg-[#133828] text-[#F9F6F0] rounded-br-sm'
                              : 'bg-white border border-[#E5DDD0] text-[#1C2A22] rounded-bl-sm'
                          }`}
                        >
                          <span className="whitespace-pre-wrap break-words">{msg.text.split('**').map((part, i) => i % 2 ? <strong key={i}>{part}</strong> : part)}</span>
                        </div>
                      </Motion.div>
                    ))}

                    {chatLoading && (
                      <div className="flex justify-start">
                        <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#E5DDD0] bg-white px-4 py-3 shadow-sm">
                          <span className="h-2 w-2 rounded-full bg-[#2E8B57] animate-bounce" />
                          <span
                            className="h-2 w-2 rounded-full bg-[#2E8B57] animate-bounce"
                            style={{ animationDelay: '0.15s' }}
                          />
                          <span
                            className="h-2 w-2 rounded-full bg-[#2E8B57] animate-bounce"
                            style={{ animationDelay: '0.3s' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Suggested Question Chips */}
                  <div className="border-t border-[#EFE9DD] bg-white px-4 pt-3 pb-2">
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {SUGGESTED_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          onClick={() => sendChat(q)}
                          className="shrink-0 rounded-full border border-[#E5DDD0] bg-[#F9F6F0] px-3 py-1.5 text-[11px] font-medium text-[#133828] hover:border-[#2E8B57] hover:bg-[#F2F9F5] transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Input Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendChat(chatInput);
                    }}
                    className="flex items-center gap-2 border-t border-[#EFE9DD] bg-white p-3.5"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask about swaps, spice, timing..."
                      className="flex-1 rounded-full border border-[#E5DDD0] bg-[#F9F6F0] px-4 py-2.5 text-sm text-[#1C2A22] placeholder-[#7A8F82] focus:border-[#2E8B57] focus:outline-none focus:ring-2 focus:ring-[#2E8B57]/15"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || chatLoading}
                      aria-label="Send message"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#133828] text-white shadow-sm hover:bg-[#1B4D38] transition-colors disabled:opacity-45"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </aside>
            </section>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-[#E5DDD0] bg-[#F4EFE6] px-5 py-5 text-center text-xs text-[#5B7064] sm:px-8 lg:px-10">
          © 2026 Aahara.AI · Developed by Vara Prasad · Visakhapatnam
        </footer>
      </div>
    </div>
    </div>
  );
}
