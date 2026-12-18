import { useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { IngredientEntry, IngredientResults } from '../components/IngredientEntry';
import useIngredientSearch from '../components/useIngredientSearch';
import { Plus, X, Sparkles, Utensils, ArrowRight, Trash2, Check } from 'lucide-react';

// Quick-add common kitchen staples
const QUICK_ADD_SUGGESTIONS = [
  'Onion',
  'Tomato',
  'Potato',
  'Garlic',
  'Ginger',
  'Rice',
  'Chicken',
  'Paneer',
];
function formatIngredientName(raw) {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export default function ManualEntryPage() {
  const restored = useLocation().state?.restoreState;
  const [inputValue, setInputValue] = useState(restored?.input || '');
  const [ingredients, setIngredients] = useState(() =>
    [...new Set((restored?.ingredients || []).map(formatIngredientName).filter(Boolean))]
  );
  const search = useIngredientSearch(ingredients, { ingredients, input: inputValue });
  const { isGenerating, handleFindRecipes, resetSearch } = search;
  const inputRef = useRef(null);
  const [isFocused, setIsFocused] = useState(false);
  const [toast, setToast] = useState(null);
  const [inlineFeedback, setInlineFeedback] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const showInlineFeedback = (msg) => {
    setInlineFeedback(msg);
    setTimeout(() => setInlineFeedback(null), 3200);
  };

  // Add one or more comma-separated ingredients with duplicate prevention
  const addIngredientsFromString = (rawString) => {
    const tokens = rawString
      .split(',')
      .map(formatIngredientName)
      .filter((t) => t.length > 0);

    if (tokens.length === 0) return;

    const existingLower = new Set(ingredients.map((i) => i.toLowerCase()));
    const added = [];
    const duplicates = [];

    tokens.forEach((token) => {
      const key = token.toLowerCase();
      if (existingLower.has(key)) {
        duplicates.push(token);
      } else {
        existingLower.add(key);
        added.push(token);
      }
    });

    if (added.length > 0) {
      resetSearch();
    setIngredients((prev) => [...prev, ...added]);
    }

    if (duplicates.length > 0) {
      const dupText =
        duplicates.length === 1
          ? `"${duplicates[0]}" is already in your list.`
          : `Skipped duplicate(s): ${duplicates.join(', ')}.`;
      showInlineFeedback(dupText);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    addIngredientsFromString(inputValue);
    setInputValue('');
    inputRef.current?.focus();
  };

  const handleQuickAdd = (item) => {
    const exists = ingredients.some((i) => i.toLowerCase() === item.toLowerCase());
    if (exists) {
      showInlineFeedback(`"${item}" is already added.`);
      return;
    }
    resetSearch();
    setIngredients((prev) => [...prev, item]);
    showToast(`Added ${item} to your kitchen list.`);
  };

  const handleRemoveIngredient = (target) => {
    resetSearch();
    setIngredients((prev) => prev.filter((item) => item !== target));
  };

  const handleClearAll = () => {
    resetSearch();
    setIngredients([]);
    showToast('Ingredient list cleared.');
  };

  return (
    <IngredientEntry>
      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toast && (
          <Motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-[#133828] px-5 py-3.5 text-sm font-medium text-[#F9F6F0] shadow-2xl border border-[#2E8B57]/40"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D97736] text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span>{toast}</span>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT */}
      <main className="relative flex-1 overflow-x-clip px-5 py-10 sm:px-8 lg:py-14">
        {/* Subtle Decorative Botanical Line Art SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="pointer-events-none fixed right-[-40px] top-28 hidden h-64 w-64 text-[#2E8B57]/[0.07] lg:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M110 200 C110 130, 145 75, 195 30" strokeLinecap="round" />
          <path d="M118 150 C80 140, 55 110, 48 72 C85 78, 112 108, 118 150 Z" />
          <path d="M138 108 C165 102, 192 80, 200 45 C166 50, 144 74, 138 108 Z" />
          <path d="M126 128 C98 110, 82 82, 82 48 C110 64, 125 94, 126 128 Z" />
        </svg>

        <div className="relative mx-auto max-w-4xl space-y-8">
          {/* HERO SECTION */}
          <Motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-center space-y-3"
          >
            <h1 className="font-editorial text-4xl font-semibold tracking-tight text-[#133828] sm:text-5xl lg:text-[54px] leading-[1.08]">
              Tell Us What You Have
            </h1>
            <p className="mx-auto max-w-xl text-base text-[#5B7064] sm:text-lg">
              Enter your ingredients and turn everyday items into delicious meals.
            </p>
          </Motion.section>

          {/* 2, 3, 4, 5. UNIFIED DISTRACTION-FREE INPUT STUDIO CARD */}
          <Motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.4 }}
            className="rounded-[30px] border border-[#E5DDD0] bg-white p-6 shadow-[0_18px_50px_-24px_rgba(19,56,40,0.18)] sm:p-9 space-y-8"
          >
            {/* Ingredient Input Form */}
            <div className="space-y-2.5">
              <form
                onSubmit={handleFormSubmit}
                className={`flex flex-col gap-3 rounded-2xl border-2 bg-[#FAF8F4] p-2 transition-all duration-200 sm:flex-row sm:items-center ${
                  isFocused
                    ? 'border-[#2E8B57] bg-white ring-4 ring-[#2E8B57]/10 shadow-sm'
                    : 'border-[#E5DDD0] hover:border-[#2E8B57]/50'
                }`}
              >
                <div className="flex flex-1 items-center gap-3 px-3 py-1.5">
                  <Utensils
                    className={`h-5 w-5 shrink-0 transition-colors ${
                      isFocused ? 'text-[#2E8B57]' : 'text-[#7A8F82]'
                    }`}
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="e.g., Chicken, Onion, Tomato, Garlic..."
                    className="w-full bg-transparent text-base text-[#1C2A22] placeholder-[#8C9E93] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D97736] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#C26528] active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  Add Ingredient
                </button>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs text-[#5B7064]">
                  Tip: Separate multiple items with commas or press{' '}
                  <kbd className="rounded border border-[#E5DDD0] bg-[#FAF8F4] px-1.5 py-0.5 font-sans text-[11px] font-semibold text-[#133828]">
                    Enter
                  </kbd>
                </p>

                <AnimatePresence>
                  {inlineFeedback && (
                    <Motion.p
                      initial={{ opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs font-medium text-[#D97736]"
                    >
                      {inlineFeedback}
                    </Motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Quick Add Suggestions */}
            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5B7064]">
                Quick Add Staples
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_ADD_SUGGESTIONS.map((item) => {
                  const alreadyAdded = ingredients.some(
                    (i) => i.toLowerCase() === item.toLowerCase()
                  );
                  return (
                    <Motion.button
                      key={item}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleQuickAdd(item)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                        alreadyAdded
                          ? 'border-[#2E8B57]/30 bg-[#F2F9F5] text-[#2E8B57]'
                          : 'border-[#E5DDD0] bg-[#FAF8F4] text-[#1C2A22] hover:border-[#2E8B57] hover:bg-white'
                      }`}
                    >
                      {alreadyAdded ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-[#D97736]" />
                      )}
                      {item}
                    </Motion.button>
                  );
                })}
              </div>
            </div>

            {/* Selected Ingredients Section */}
            <div className="space-y-4 border-t border-[#EFE9DD] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-editorial text-xl font-semibold text-[#133828]">
                    Your Kitchen List
                  </h2>
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#2E8B57] px-2 text-xs font-bold text-white">
                    {ingredients.length}
                  </span>
                </div>

                {ingredients.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#5B7064] transition-colors hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                )}
              </div>

              {ingredients.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DDD3C3] bg-[#FAF8F4] px-5 py-8 text-center">
                  <p className="text-sm font-medium text-[#5B7064]">
                    Your kitchen list is empty.
                  </p>
                  <p className="mt-1 text-xs text-[#7A8F82]">
                    Type an ingredient above or tap a quick-add staple to get started.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence>
                    {ingredients.map((item) => (
                      <Motion.span
                        key={item}
                        layout
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.75 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/30 bg-[#F2F9F5] pl-4 pr-2 py-1.5 text-sm font-medium text-[#133828] shadow-sm"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredient(item)}
                          aria-label={`Remove ${item}`}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[#5B7064] transition-colors hover:bg-[#133828] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </Motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Find Recipes Action Row */}
            <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#EFE9DD] pt-6 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={ingredients.length === 0 || isGenerating}
                onClick={handleFindRecipes}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold shadow-md transition-all ${
                  ingredients.length === 0 || isGenerating
                    ? 'cursor-not-allowed bg-[#133828]/45 text-[#F9F6F0]/80'
                    : 'bg-[#133828] text-[#F9F6F0] hover:bg-[#1B4D38] active:scale-[0.98]'
                }`}
              >
                <Sparkles
                  className={`h-4 w-4 text-[#E9A16B] ${isGenerating ? 'animate-spin' : ''}`}
                />
                {isGenerating ? 'Crafting Recipe Ideas...' : 'Find Recipes'}
                {!isGenerating && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
          </Motion.section>
        </div>


        <IngredientResults search={search} ingredients={ingredients} />
      </main>
    </IngredientEntry>
  );
}
