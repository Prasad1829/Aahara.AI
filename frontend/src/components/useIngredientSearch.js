import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { API_BASE } from '../config/api';

export default function useIngredientSearch(ingredients, formState) {
  const navigate = useNavigate();
  const location = useLocation();
  const restoredState = location.state?.restoreState;
  const resultsRef = useRef(null);
  const pending = useRef(null);
  const [hasGenerated, setHasGenerated] = useState(Boolean(restoredState?.recommendedRecipes || restoredState?.additionalRecipes));
  const [loading, setLoading] = useState(false);
  const [recommendedRecipes, setRecommendedRecipes] = useState(restoredState?.recommendedRecipes || []);
  const [additionalRecipes, setAdditionalRecipes] = useState(restoredState?.additionalRecipes || []);
  const [error, setError] = useState(restoredState?.error || null);

  useEffect(() => () => pending.current?.abort(), []);

  function resetSearch() {
    pending.current?.abort();
    setLoading(false);
    setHasGenerated(false);
    setRecommendedRecipes([]);
    setAdditionalRecipes([]);
    setError(null);
  }

  async function handleFindRecipes() {
    if (!ingredients.length || loading) return;
    const controller = new AbortController();
    pending.current = controller;
    setHasGenerated(false);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setLoading(true);
    setError(null);
    setRecommendedRecipes([]);
    setAdditionalRecipes([]);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${API_BASE}/recommend?ingredients=${encodeURIComponent(ingredients.join(","))}`,
        { signal: controller.signal, headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (res.status === 401) {
        localStorage.removeItem("token");
        navigate("/auth", { replace: true });
        return;
      }
      if (!res.ok) throw new Error(data.detail || "Failed to fetch recipes");
      setRecommendedRecipes(data.recommended_recipes || []);
      setAdditionalRecipes(data.additional_recipes || []);

      setHasGenerated(true);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  function handleViewRecipe(recipe) {
    navigate('/recipe/' + encodeURIComponent(recipe.name), {
      state: {
        recipe,
        detectedIngredients: ingredients,
        returnTo: {
          path: location.pathname,
          state: { ...formState, recommendedRecipes, additionalRecipes, error },
        },
      },
    });
  }

  return {
    resultsRef, resetSearch, handleViewRecipe, handleFindRecipes, hasGenerated,
    isGenerating: loading, generationError: error, topRecipes: recommendedRecipes, additionalRecipes,
  };
}
