import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { IngredientEntry, IngredientResults } from '../components/IngredientEntry';
import useIngredientSearch from '../components/useIngredientSearch';
import { Sparkles, Check, X, ArrowRight, Trash2, Drumstick, Leaf, Utensils } from 'lucide-react';

// 8 Vegetarian Ingredients with realistic photography
const VEG_INGREDIENTS = [
  {
    id: 'onion',
    name: 'Onion',
    category: 'veg',
    image: '/vegetables/onion.jpg',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    category: 'veg',
    image: '/vegetables/tomato.jpg',
  },
  {
    id: 'potato',
    name: 'Potato',
    category: 'veg',
    image: '/vegetables/potato.jpg',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    category: 'veg',
    image: '/vegetables/carrot.jpg',
  },
  {
    id: 'cabbage',
    name: 'Cabbage',
    category: 'veg',
    image: '/vegetables/cabbage.jpg',
  },
  {
    id: 'cauliflower',
    name: 'Cauliflower',
    category: 'veg',
    image: '/vegetables/cauliflower.jpg',
  },
  {
    id: 'spinach',
    name: 'Spinach',
    category: 'veg',
    image:
      'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'paneer',
    name: 'Paneer',
    category: 'veg',
    image:
      'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80',
  },
];

// 4 Non-Vegetarian Ingredients with realistic photography
const NON_VEG_INGREDIENTS = [
  {
    id: 'chicken',
    name: 'Chicken',
    category: 'non-veg',
    image:
      'https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'mutton',
    name: 'Mutton',
    category: 'non-veg',
    image:
      'https://images.unsplash.com/photo-1603048297172-c92544798d5a?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'fish',
    name: 'Fish',
    category: 'non-veg',
    image:
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'eggs',
    name: 'Eggs',
    category: 'non-veg',
    image:
      'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=800&q=80',
  },
];

const ALL_INGREDIENTS = [...VEG_INGREDIENTS, ...NON_VEG_INGREDIENTS];
function IngredientCard({ item, isSelected, onToggle }) {
  const [imgError, setImgError] = useState(false);

  return (
    <Motion.button
      type="button"
      aria-pressed={isSelected} onClick={() => onToggle(item.id)}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.2 }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl bg-white text-left transition-all duration-200 focus:outline-none ${
        isSelected
          ? 'border-2 border-[#2E8B57] ring-4 ring-[#2E8B57]/15 shadow-[0_12px_28px_-12px_rgba(46,139,87,0.35)]'
          : 'border border-[#E5DDD0] shadow-[0_6px_20px_-14px_rgba(19,56,40,0.18)] hover:border-[#2E8B57]/50 hover:shadow-[0_12px_28px_-14px_rgba(19,56,40,0.22)]'
      }`}
    >
      {/* Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2EDE4]">
        {!imgError ? (
          <img
            src={item.image}
            alt={item.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F2EDE4] to-[#E5DDD0] text-[#5B7064]">
            {item.category === 'veg' ? (
              <Leaf className="h-8 w-8 text-[#2E8B57]/70" />
            ) : (
              <Drumstick className="h-8 w-8 text-[#D97736]/70" />
            )}
          </div>
        )}

        {/* Subtle gradient tint when selected */}
        {isSelected && (
          <div className="absolute inset-0 bg-[#2E8B57]/10 transition-opacity" />
        )}

        {/* Animated Checkmark Badge */}
        <AnimatePresence>
          {isSelected && (
            <Motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 20 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#2E8B57] text-white shadow-md ring-2 ring-white"
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
            </Motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Label Footer */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <span
          className={`text-sm font-semibold transition-colors ${
            isSelected ? 'text-[#133828]' : 'text-[#1C2A22]'
          }`}
        >
          {item.name}
        </span>
        <span
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
            item.category === 'veg' ? 'bg-[#2E8B57]' : 'bg-[#D97736]'
          }`}
          title={item.category === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
        />
      </div>
    </Motion.button>
  );
}

export default function SelectVegetablesPage() {
  const restored = useLocation().state?.restoreState;
  const [selectedIds, setSelectedIds] = useState(restored?.selected || []);
  const selectedItems = ALL_INGREDIENTS.filter(item => selectedIds.includes(item.id));
  const ingredients = selectedItems.map(item => item.name);
  const search = useIngredientSearch(ingredients, { selected: selectedIds });
  const { handleFindRecipes, isGenerating, resetSearch } = search;

  function toggleIngredient(id) {
    resetSearch();
    setSelectedIds(previous => previous.includes(id)
      ? previous.filter(value => value !== id)
      : [...previous, id]);
  }

  function handleClearAll() {
    resetSearch();
    setSelectedIds([]);
  }

  return (
    <IngredientEntry>
      {/* MAIN CONTENT */}
      <main className="flex-1 px-5 py-8 pb-36 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl space-y-12">
          {/* 2. HERO HEADER SECTION */}
          <Motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
          >
            <div className="max-w-2xl space-y-2.5">
              <h1 className="font-editorial text-4xl font-semibold tracking-tight text-[#133828] sm:text-5xl">
                What’s in Your Kitchen?
              </h1>
              <p className="text-base text-[#5B7064] sm:text-lg">
                Select the ingredients you have and discover delicious recipes you can make.
              </p>
            </div>

            <div className="self-start md:self-auto rounded-full border border-[#E5DDD0] bg-white px-4 py-2 text-xs font-medium text-[#5B7064] shadow-sm">
              Tap any card to select or deselect
            </div>
          </Motion.section>

          {/* 3. VEGETARIAN INGREDIENTS SECTION */}
          <section className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded border-2 border-[#2E8B57] bg-[#F2F9F5]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2E8B57]" />
                </span>
                <h2 className="font-editorial text-2xl font-semibold text-[#133828] sm:text-[26px]">
                  Vegetarian Ingredients
                </h2>
              </div>
              <span className="rounded-full bg-[#E5F0EA] px-3 py-1 text-xs font-semibold text-[#133828]">
                {VEG_INGREDIENTS.length} items
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {VEG_INGREDIENTS.map((item) => (
                <IngredientCard
                  key={item.id}
                  item={item}
                  isSelected={selectedIds.includes(item.id)}
                  onToggle={toggleIngredient}
                />
              ))}
            </div>
          </section>

          {/* 4. NON-VEGETARIAN INGREDIENTS SECTION */}
          <section className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded border-2 border-[#C2410C] bg-[#FDF0E6]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C2410C]" />
                </span>
                <h2 className="font-editorial text-2xl font-semibold text-[#133828] sm:text-[26px]">
                  Non-Vegetarian Ingredients
                </h2>
              </div>
              <span className="rounded-full bg-[#FDF0E6] px-3 py-1 text-xs font-semibold text-[#B45920]">
                {NON_VEG_INGREDIENTS.length} items
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {NON_VEG_INGREDIENTS.map((item) => (
                <IngredientCard
                  key={item.id}
                  item={item}
                  isSelected={selectedIds.includes(item.id)}
                  onToggle={toggleIngredient}
                />
              ))}
            </div>
          </section>

          {/* 6. PROMINENT SELECTED INGREDIENTS PANEL */}
          <section className="sticky bottom-4 z-20 rounded-[26px] border border-[#E5DDD0] bg-white/95 p-4 shadow-[0_18px_45px_-18px_rgba(19,56,40,0.28)] backdrop-blur-md sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-3">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#133828]">
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#2E8B57] px-1.5 text-xs font-bold text-white">
                      {selectedIds.length}
                    </span>
                    {selectedIds.length === 1
                      ? '1 ingredient selected'
                      : `${selectedIds.length} ingredients selected`}
                  </span>

                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[#5B7064] transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Clear All
                    </button>
                  )}
                </div>

                {/* Removable Chips */}
                <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto pr-1">
                  {selectedItems.length === 0 ? (
                    <p className="text-xs text-[#7A8F82]">
                      No ingredients selected yet. Tap cards above to build your basket.
                    </p>
                  ) : (
                    <AnimatePresence>
                      {selectedItems.map((item) => (
                        <Motion.span
                          key={item.id}
                          layout
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#2E8B57]/30 bg-[#F2F9F5] pl-3 pr-1.5 py-1 text-xs font-medium text-[#133828]"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.category === 'veg' ? 'bg-[#2E8B57]' : 'bg-[#D97736]'
                            }`}
                          />
                          {item.name}
                          <button
                            type="button"
                            onClick={() => toggleIngredient(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-4 w-4 items-center justify-center rounded-full text-[#5B7064] hover:bg-[#133828] hover:text-white transition-colors"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Motion.span>
                      ))}
                    </AnimatePresence>
                  )}
                </div>
              </div>

              {/* Primary CTA Button */}
              <button
                type="button"
                disabled={selectedIds.length === 0 || isGenerating}
                onClick={handleFindRecipes}
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold shadow-md transition-all ${
                  selectedIds.length === 0 || isGenerating
                    ? 'cursor-not-allowed bg-[#133828]/50 text-[#F9F6F0]/80'
                    : 'bg-[#133828] text-[#F9F6F0] hover:bg-[#1B4D38] active:scale-[0.98]'
                }`}
              >
                <Sparkles
                  className={`h-4 w-4 text-[#E9A16B] ${isGenerating ? 'animate-spin' : ''}`}
                />
                {isGenerating ? 'Finding Recipes...' : 'Find Recipes'}
                {!isGenerating && <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
          </section>


          <IngredientResults visual search={search} ingredients={ingredients} />
        </div>
      </main>
    </IngredientEntry>
  );
}
