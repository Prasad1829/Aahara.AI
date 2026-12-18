import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import RecipeCollection from '../components/RecipeCollection';

import { API_BASE } from "../config/api";

export default function History() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clearLoading, setClearLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_BASE}/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to load history");
        if (!cancelled) setItems(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load history");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const goToRecipe = (item) => {
    navigate(`/recipe/${encodeURIComponent(item.recipe_name)}`, {
      state: {
        recipe: {
          name: item.recipe_name,
          is_veg: item.is_veg,
          cooking_time_minutes: item.cooking_time_minutes,
          image_url: item.image_url,
        },
      },
    });
  };

  const clearAllHistory = async () => {
    if (clearLoading || items.length === 0) return;

    setClearLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      for (const item of items) {
        const res = await fetch(`${API_BASE}/history/${item.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.detail || "Failed to clear history");
        }
      }
      setItems([]);
    } catch (err) {
      setError(err.message || "Failed to clear history");
    } finally {
      setClearLoading(false);
    }
  };

  return (
    <RecipeCollection items={items} loading={loading} error={error} onOpen={goToRecipe}
      onClear={clearAllHistory} clearing={clearLoading} />
  );
}
