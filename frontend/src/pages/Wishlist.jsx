import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import RecipeCollection from '../components/RecipeCollection';

import { API_BASE } from "../config/api";

export default function Wishlist() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_BASE}/wishlist`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to load wishlist");
        if (!cancelled) setItems(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load wishlist");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const goToRecipe = (recipe) => {
    navigate(`/recipe/${encodeURIComponent(recipe.name)}`, {
      state: { recipe },
    });
  };

  const removeFromWishlist = async (event, recipe) => {
    event.stopPropagation();
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE}/wishlist/${recipe.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to remove from wishlist");
      }
      setItems((prev) => prev.filter((item) => item.id !== recipe.id));
    } catch (err) {
      setError(err.message || "Failed to remove from wishlist");
    }
  };

  return (
    <RecipeCollection items={items} loading={loading} error={error} onOpen={goToRecipe} onRemove={removeFromWishlist} />
  );
}
