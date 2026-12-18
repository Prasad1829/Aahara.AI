import brandLogo from '../assets/splash-logo.png';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { ArrowLeft, Clock, Leaf, Eye, ArrowRight, Flame, AlertCircle, RotateCcw, Sparkles, Utensils } from 'lucide-react';
import { API_BASE } from '../config/api';
import RecipeImage from './RecipeImage';
import './IngredientEntry.css';

export function IngredientEntry({ children }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  useEffect(() => {
    const controller = new AbortController();
    fetch(API_BASE + '/auth/me', {
      signal: controller.signal,
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
    }).then(res => res.ok ? res.json() : null)
      .then(data => { if (data) setProfile(data); })
      .catch(() => { /* Keep the cached profile while offline. */ });
    return () => controller.abort();
  }, []);
  const displayName = profile?.full_name?.trim() || profile?.email?.split('@')[0] || 'Chef';
  const initials = displayName.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

  return (
    <div className="aahara-entry">
    <div
      className="min-h-screen flex flex-col bg-[#F9F6F0] text-[#1C2A22] selection:bg-[#133828] selection:text-[#F9F6F0]"
      style={{
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Google Fonts & Shimmer Animation */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .font-editorial { font-family: 'Fraunces', Georgia, serif; }
        @keyframes shimmerSlide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer-slide {
          animation: shimmerSlide 1.5s ease-in-out infinite;
        }
      `}</style>
      {/* 1. STICKY TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-30 border-b border-[#E5DDD0] bg-[#F9F6F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-4 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2 font-editorial text-xl sm:text-2xl font-bold text-[#133828]">
              <img src={brandLogo} alt="" className="h-[1em] w-[1em] shrink-0 object-contain mix-blend-multiply" />
              <span>Aahara.Ai</span>
            </div>

            <span className="hidden h-5 w-px bg-[#E5DDD0] sm:inline-block" />

            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#133828] shadow-sm transition-all hover:border-[#133828]/40 hover:bg-[#F2EDE4]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Dashboard</span>
              <span className="sm:hidden">Back</span>
            </button>
          </div>

          <button aria-label={displayName} onClick={() => navigate("/profile")} className="flex items-center gap-2 rounded-full border border-[#E5DDD0] bg-white py-1 pl-1 pr-3 text-xs font-semibold shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E8B57] text-[11px] font-semibold text-white">
              {initials}
            </span>
            <span className="hidden sm:inline truncate max-w-44 text-[#2E8B57]">{displayName}</span>
          </button>
        </div>
      </header>

      {children}
      <footer className="border-t border-[#E5DDD0] bg-[#F4EFE6] py-5 text-center text-xs text-[#5B7064]">
        ? 2026 Aahara.AI
      </footer>
    </div>
    </div>
  );
}

function RecipeCard({ recipe: value, isPrimary = false, onSelect, ingredients }) {
  const recipe = typeof value === 'string' ? { name: value } : value;
  const score = recipe.match_score;
  return (
    <Motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="group flex flex-col overflow-hidden rounded-[26px] border border-[#E5DDD0] bg-white shadow-[0_12px_32px_-18px_rgba(19,56,40,0.16)]"
    >
      <div className={`relative overflow-hidden bg-[#F2EDE4] ${isPrimary ? 'h-52' : 'h-44'}`}>

        <RecipeImage name={recipe.name} ingredients={recipe.ingredients || recipe.matched_ingredients || ingredients}
          imageUrl={recipe.image_url} imageFallbackUrl={recipe.image_fallback_url}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        {recipe.is_veg != null && (
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm ${
            recipe.is_veg ? 'bg-[#2E8B57]' : 'bg-[#D97736]'
          }`}
        >
          {recipe.is_veg && <Leaf className="h-3 w-3" />}
          {recipe.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
        </span>
        )}
        {Number.isFinite(score) && (
        <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#133828] shadow-sm">
          {Math.round(score <= 1 ? score * 100 : score)}% Match
        </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          {!!recipe.cooking_time_minutes && (
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#5B7064]">
            <Clock className="h-3.5 w-3.5 text-[#D97736]" />
            <span>{recipe.cooking_time_minutes} min</span>
          </div>
          )}
          <h3
            className={`font-editorial font-semibold leading-snug text-[#133828] ${
              isPrimary ? 'text-xl' : 'text-lg'
            }`}
          >
            {recipe.name}
          </h3>

          {/* Matched Ingredient Tags */}
          {recipe.matched_ingredients?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {recipe.matched_ingredients.map((name) => (
                <span
                  key={name}
                  className="rounded-full border border-[#2E8B57]/25 bg-[#F2F9F5] px-2.5 py-0.5 text-[11px] font-medium text-[#133828]"
                >
                  {name}
                </span>
              ))}
            </div>
          )}
          {!!recipe.missing_ingredients?.length && (
            <p className="mt-2 text-xs text-[#5B7064]">Add: {recipe.missing_ingredients.join(', ')}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(recipe)}
          className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${
            isPrimary
              ? 'bg-[#133828] text-[#F9F6F0] shadow-sm hover:bg-[#1B4D38]'
              : 'border border-[#133828]/25 bg-[#F9F6F0] text-[#133828] hover:bg-[#133828] hover:text-white'
          }`}
        >
          <Eye className={`h-4 w-4 ${isPrimary ? 'text-[#E9A16B]' : ''}`} />
          View Recipe
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </Motion.div>
  );
}

export function IngredientResults({ search, ingredients, visual = false }) {
  const { resultsRef, isGenerating, generationError, handleFindRecipes, hasGenerated,
    topRecipes, additionalRecipes, handleViewRecipe } = search;
  return (
        <div ref={resultsRef} aria-live="polite" className="mx-auto mt-12 max-w-6xl scroll-mt-24 space-y-10">
          {/* Loading Animation */}
          {isGenerating && (
            <div className="space-y-6">
              <div className="relative overflow-hidden rounded-2xl border border-[#2E8B57]/30 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#133828]">
                  <Flame className="h-4 w-4 animate-pulse text-[#D97736]" />
                  <span>
                    Analyzing <strong>{ingredients.join(', ')}</strong> for delicious matches...
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DD]">
                  <div className="animate-shimmer-slide h-full w-1/2 rounded-full bg-gradient-to-r from-[#2E8B57] via-[#D97736] to-[#2E8B57]" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="overflow-hidden rounded-[26px] border border-[#E5DDD0] bg-white"
                  >
                    <div className="h-52 animate-pulse bg-[#EFE9DD]" />
                    <div className="space-y-3 p-5">
                      <div className="h-3 w-20 animate-pulse rounded bg-[#EFE9DD]" />
                      <div className="h-5 w-3/4 animate-pulse rounded bg-[#EFE9DD]" />
                      <div className="h-9 w-full animate-pulse rounded-full bg-[#EFE9DD]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error State with Retry */}
          {!isGenerating && generationError && (
            <Motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto flex max-w-3xl flex-col items-start justify-between gap-4 rounded-3xl border border-red-200 bg-red-50 p-6 text-red-900 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <h3 className="text-sm font-semibold">Couldn’t fetch recipes</h3>
                  <p className="mt-0.5 text-xs text-red-800">{generationError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFindRecipes}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#133828] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B4D38]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </button>
            </Motion.div>
          )}


          {visual ? (
            <>
            {!isGenerating && !generationError && !hasGenerated && (
              <div className="rounded-[28px] border border-[#E5DDD0] bg-white px-6 py-14 text-center shadow-sm">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EDE4] text-[#133828]">
                  <Utensils className="h-7 w-7 text-[#D97736]" />
                </div>
                <h2 className="font-editorial text-2xl font-semibold text-[#133828]">
                  Ready to discover tonight’s meal?
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#5B7064]">
                  Select one or more ingredients above and press{' '}
                  <strong className="text-[#133828]">Find Recipes</strong> to see personalized matches tailored to your kitchen.
                </p>
              </div>
            )}
            </>
          ) : (
            <>
          {!isGenerating && !generationError && !hasGenerated && (
            <div className="mx-auto max-w-3xl rounded-[28px] border border-[#E5DDD0] bg-white px-6 py-12 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EDE4] text-[#133828]">
                <Sparkles className="h-6 w-6 text-[#D97736]" />
              </div>
              <h2 className="font-editorial text-2xl font-semibold text-[#133828]">
                Your personalized recipes will appear here
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#5B7064]">
                Add the ingredients you have on hand and click{' '}
                <strong className="text-[#133828]">Find Recipes</strong> to unlock tailored meal ideas.
              </p>
            </div>
          )}
            </>
          )}
          {/* Recipe Recommendations Grids */}
          {!isGenerating && !generationError && hasGenerated && (
            <Motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-10"
            >

              {!topRecipes.length && !additionalRecipes.length && (
                <p className="text-center text-[#133828]">No matches yet. Try changing your ingredients.</p>
              )}
              {topRecipes.length > 0 && (
              <div className="space-y-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97736]">
                    Best Matches
                  </p>
                  <h2 className="font-editorial text-3xl font-semibold text-[#133828]">
                    Top Recommended Recipes
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {topRecipes.map((recipe, index) => (
                    <RecipeCard
                      key={recipe.id ?? index} ingredients={ingredients}
                      recipe={recipe}
                      isPrimary
                      onSelect={handleViewRecipe}
                    />
                  ))}
                </div>
              </div>
              )}
              {additionalRecipes.length > 0 && (
              <div className="space-y-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2E8B57]">
                    More To Explore
                  </p>
                  <h2 className="font-editorial text-2xl font-semibold text-[#133828] sm:text-3xl">
                    Additional Suggestions
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {additionalRecipes.map((recipe, index) => (
                    <RecipeCard
                      key={recipe.id ?? index} ingredients={ingredients}
                      recipe={recipe}
                      onSelect={handleViewRecipe}
                    />
                  ))}
                </div>
              </div>
              )}
            </Motion.div>
          )}
        </div>
  );
}
