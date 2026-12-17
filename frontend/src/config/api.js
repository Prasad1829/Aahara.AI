// Centralized API configuration for Aahara.AI frontend
// In development, defaults to local backend at http://localhost:8000
// Can be overridden via VITE_API_BASE_URL in .env files

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

export default API_BASE;
