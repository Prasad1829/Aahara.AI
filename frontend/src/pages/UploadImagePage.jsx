import { useEffect, useCallback, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "framer-motion";
import brandLogo from '../assets/splash-logo.png';
import {
  ArrowLeft,
  Upload,
  Camera,
  X,
  Plus,
  Sparkles,
  Clock,
  Leaf,
  Check,
  AlertCircle,
  RotateCcw,
  Trash2,
  Image as ImageIcon,
  ArrowRight,
  Eye,
  Utensils,
} from 'lucide-react';
import RecipeImage from "../components/RecipeImage";
import "./UploadImagePage.css";
import { API_BASE } from "../config/api";

export default function UploadImagePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const restoredState = location.state?.restoreState;
  const [files, setFiles] = useState(restoredState?.files || []);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(restoredState?.results || []);
  const [recommendedRecipes, setRecommendedRecipes] = useState(restoredState?.recommendedRecipes || []);
  const [additionalRecipes, setAdditionalRecipes] = useState(restoredState?.additionalRecipes || []);
  const [error, setError] = useState(restoredState?.error || null);
  const [dragOver, setDragOver] = useState(false);
  const [showWebcam, setShowWebcam] = useState(false);
  const [stream, setStream] = useState(null);
  const streamRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const fileInputRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [removedIngredients, setRemovedIngredients] = useState(restoredState?.removedIngredients || []);
  const [profile, setProfile] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));

  useEffect(() => {
    const controller = new AbortController();
    fetch(API_BASE + "/auth/me", {
      headers: { Authorization: "Bearer " + localStorage.getItem("token") },
      signal: controller.signal,
    }).then(response => response.ok ? response.json() : null)
      .then(data => { if (data) setProfile(data); })
      .catch(() => { /* Keep the signed-in profile when offline. */ });
    return () => controller.abort();
  }, []);
  const displayName = profile?.full_name?.trim() || profile?.email?.split("@")[0] || "Chef";
  const initials = displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  function resetAnalysis() {
    setResults([]);
    setRecommendedRecipes([]);
    setAdditionalRecipes([]);
    setRemovedIngredients([]);
    setAnalysisError(null);
    setError(null);
  }

  function addFiles(newFiles) {
    if (busy) return;
    const photos = Array.from(newFiles).filter(file => file.type.startsWith("image/"));
    if (photos.length) {
      resetAnalysis();
      setFiles(prev => [...prev, ...photos.map(file => ({ file, preview: URL.createObjectURL(file) }))]);
    }
    if (photos.length !== newFiles.length) setError("Please choose image files only.");
  }

  function removeFile(index) {
    setFiles(prev => prev.filter((_, i) => i !== index));
    resetAnalysis();
  }

  function handleClearAll() {
    setFiles([]);
    resetAnalysis();
  }

  // ── Stop camera stream completely ──
  const stopStream = (s) => {
    if (s) {
      s.getTracks().forEach((track) => {
        track.stop();
        track.enabled = false;
      });
    }
  };

  // ── Open Camera ──
  const cameraActive = useRef(false);
  const openCamera = useCallback(async (e) => {
    e?.stopPropagation();
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (!cameraActive.current) {
        mediaStream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setError(null);
      setCameraReady(false);
      setShowWebcam(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play();
        }
      }, 100);
    } catch {
      setError("Camera access denied. Please allow camera permission and try again.");
    }
  }, []);

  useEffect(() => {
    cameraActive.current = true;
    return () => {
      cameraActive.current = false;
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  useEffect(() => {
    if (!location.state?.openCamera) return;
    // Consume the request once so returning via browser history won't restart the camera.
    const timer = setTimeout(() => {
      navigate(location.pathname, { replace: true, state: null });
      openCamera();
    }, 0);
    return () => clearTimeout(timer);
  }, [location.pathname, location.state, navigate, openCamera]);

  // ── Close Camera — stream completely stop ──
  const closeWebcam = () => {
    const activeStream = videoRef.current?.srcObject || streamRef.current || stream;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    stopStream(activeStream);
    streamRef.current = null;
    setStream(null);
    setShowWebcam(false);
  };

  // ── Capture Photo — camera auto close ──
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob((blob) => {

      if (!blob) return;
      const file = new File([blob], 'camera_' + Date.now() + '.jpg', { type: "image/jpeg" });
      setFiles(prev => [...prev, { file, preview: URL.createObjectURL(blob), source: "camera" }]);
      resetAnalysis();
      closeWebcam();
    }, "image/jpeg", 0.92);
  };

  async function recommend(combinedIngredients) {
    if (!combinedIngredients.length) return;
    const token = localStorage.getItem("token");
    const res = await fetch(
      `${API_BASE}/recommend?ingredients=${encodeURIComponent(combinedIngredients.join(","))}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await res.json();
    if (res.ok) {
      setRecommendedRecipes(data.recommended_recipes || []);
      setAdditionalRecipes(data.additional_recipes || []);

    } else {
      throw new Error(data.detail || "Could not load recipe recommendations.");
    }
  }

  async function toggleIngredientChip(name) {
    const removed = removedIngredients.includes(name)
      ? removedIngredients.filter(item => item !== name)
      : [...removedIngredients, name];
    setRemovedIngredients(removed);
    setRecommendedRecipes([]);
    setAdditionalRecipes([]);
    setAnalysisError(null);
    setRefreshing(true);
    try {
      await recommend(allIngredients.filter(item => !removed.includes(item)));
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  const handleSubmit = async () => {
    const uploadableFiles = files.filter((entry) => entry?.file);
    if (uploadableFiles.length === 0) return;
    resetAnalysis();
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const allResults = [];
      for (const { file } of uploadableFiles) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`${API_BASE}/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          allResults.push({ error: data.detail || "Upload failed" });
        } else {
          allResults.push({
            ingredients: data.detected_ingredients || [],
            detection: data.detection,
            recommended: data.recommended_recipes || [],
            additional: data.additional_recipes || [],
          });
        }
      }
      setResults(allResults);
      const combinedIngredients = [...new Set(allResults.flatMap((r) => r.ingredients || []))];
      await recommend(combinedIngredients);
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const allIngredients = [...new Set(results.flatMap((r) => r.ingredients || []))];

  const [refreshing, setRefreshing] = useState(false);
  const activeIngredients = allIngredients.filter(name => !removedIngredients.includes(name));
  const hasAnalyzed = results.length > 0;
  const busy = loading || refreshing;
  const images = files.map((entry, id) => {
    const result = results[id];
    const detection = result?.detection;
    return {
      id, url: entry.preview, name: entry.file?.name || entry.name, source: entry.source,
      error: result?.error,
      detected: (result?.ingredients || []).map(name => ({
        name, confidence: detection?.source === 'ml' && result.ingredients.length === 1 && detection.confidence > 0
          ? Math.round(detection.confidence * 100) : null,
      })),
    };
  });
  const uniqueIngredients = allIngredients.map(name =>
    images.flatMap(image => image.detected).find(item => item.name === name && item.confidence != null) || { name }
  );

  const goToRecipe = (recipe) => {
    navigate(`/recipe/${encodeURIComponent(recipe.name || recipe)}`, {
      state: {
        recipe,
        detectedIngredients: activeIngredients,
        returnTo: {
          path: "/upload-image",
          state: { files, removedIngredients, results, recommendedRecipes, additionalRecipes, error },
        },
      },
    });
  };

  return (
    <div className="aahara-scanner">
    <div
      className="min-h-screen flex flex-col bg-[#F9F6F0] text-[#1C2A22] selection:bg-[#133828] selection:text-[#F9F6F0]"
      style={{
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Google Fonts & Keyframes */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .font-editorial { font-family: 'Fraunces', Georgia, serif; }
        @keyframes scanLaser {
          0% { top: 8%; opacity: 0.9; }
          50% { top: 88%; opacity: 1; }
          100% { top: 8%; opacity: 0.9; }
        }
        .animate-scan-laser {
          animation: scanLaser 1.8s ease-in-out infinite;
        }
      `}</style>

      {/* Hidden Canvas for Camera Frame Capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* 1. COMPACT TOP HEADER BAR */}
      <header className="sticky top-0 z-30 border-b border-[#E5DDD0] bg-[#F9F6F0]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Aahara.AI Brand Logo */}
            <div className="flex items-center gap-2 font-editorial text-xl sm:text-2xl font-bold text-[#133828]">
              <img src={brandLogo} alt="" className="h-[1em] w-[1em] shrink-0 object-contain mix-blend-multiply" />
              <span>Aahara.Ai</span>
            </div>

            <span className="hidden h-5 w-px bg-[#E5DDD0] sm:inline-block" />

            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#133828] shadow-sm transition-all hover:border-[#133828]/40 hover:bg-[#F2EDE4]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Dashboard</span>
              <span className="sm:hidden">Back</span>
            </button>
          </div>

          {/* User Profile Pill (#2E8B57 Sea Green) */}
          <button aria-label={displayName} onClick={() => navigate("/profile")} className="flex items-center gap-2 rounded-full border border-[#E5DDD0] bg-white py-1 pl-1 pr-3 text-xs font-semibold shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2E8B57] text-[11px] font-semibold text-white">
              {initials}
            </span>
            <span className="hidden sm:inline max-w-44 truncate text-[#2E8B57]">{displayName}</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 px-5 py-8 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl space-y-10">
          {/* Editorial Heading */}
          <Motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
          >
            <div className="max-w-2xl space-y-2">
              <h1 className="font-editorial text-4xl font-semibold tracking-tight text-[#133828] sm:text-5xl">
                Scan Your Ingredients
              </h1>
              <p className="text-base text-[#5B7064] sm:text-lg">
                Snap a photo or upload your ingredients and let AI discover what you can cook.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto rounded-full border border-[#E5DDD0] bg-white px-4 py-2 text-xs font-medium text-[#5B7064] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#2E8B57] animate-pulse" />
              Supports JPG, PNG & WEBP · Multi-image
            </div>
          </Motion.section>

          {/* 2. IMAGE UPLOAD SECTION */}
          <Motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.4 }}
          >
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`relative overflow-hidden rounded-[28px] border-2 border-dashed transition-all duration-300 shadow-[0_14px_40px_-20px_rgba(19,56,40,0.16)] ${
                dragOver
                  ? 'border-[#D97736] bg-[#FDF4ED] scale-[1.005]'
                  : 'border-[#C9D6CE] bg-white hover:border-[#2E8B57]'
              }`}
            >
              {/* Subtle Food Photography Backdrop */}
              <div className="absolute inset-0">
                <img
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1500&q=80"
                  alt="Fresh vegetables on kitchen counter"
                  className="h-full w-full object-cover opacity-[0.12]"
                />
                <div className="absolute inset-0 bg-gradient-to-br from-[#F9F6F0]/90 via-white/80 to-[#EBF3EE]/90" />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <div className="relative flex flex-col items-center justify-center px-6 py-12 text-center sm:px-10 sm:py-16">
                {/* Animated Upload Icon */}
                <Motion.div
                  animate={{ y: dragOver ? -6 : [0, -5, 0] }}
                  transition={{
                    duration: dragOver ? 0.2 : 3.2,
                    repeat: dragOver ? 0 : Infinity,
                    ease: 'easeInOut',
                  }}
                  className={`mb-5 flex h-18 w-18 items-center justify-center rounded-2xl p-4 shadow-md transition-colors ${
                    dragOver
                      ? 'bg-[#D97736] text-white'
                      : 'bg-[#133828] text-[#E9A16B]'
                  }`}
                >
                  <Upload className="h-8 w-8" />
                </Motion.div>

                <h2 className="font-editorial text-2xl font-semibold text-[#133828] sm:text-3xl">
                  {dragOver
                    ? 'Release to add your photos'
                    : 'Drag & drop ingredient photos here'}
                </h2>
                <p className="mt-2 max-w-md text-sm text-[#5B7064]">
                  Upload clear photos of fresh vegetables, pantry items, or spice labels. You can add multiple images at once.
                </p>

                {/* Primary Actions */}
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={busy} onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#133828] px-6 py-3 text-sm font-semibold text-[#F9F6F0] shadow-md transition-all hover:bg-[#1B4D38] active:scale-[0.98]"
                  >
                    <Upload className="h-4 w-4 text-[#E9A16B]" />
                    Drop Photo
                  </button>

                  <button
                    type="button"
                    disabled={busy} onClick={openCamera}
                    className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57] bg-white px-6 py-3 text-sm font-semibold text-[#2E8B57] shadow-sm transition-all hover:bg-[#2E8B57] hover:text-white active:scale-[0.98]"
                  >
                    <Camera className="h-4 w-4" />
                    Open Camera
                  </button>
                </div>

                {/* Format Hint */}
                <p className="mt-5 text-[11px] font-medium uppercase tracking-wider text-[#6C8075]">
                  JPG · PNG · WEBP · Up to 10 MB per image
                </p>
              </div>
            </div>

            {/* Validation Error Alert */}
            <AnimatePresence>
              {error && (
                <Motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-900"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                  <button
                    onClick={() => setError(null)}
                    className="rounded-lg p-1 hover:bg-red-100"
                    aria-label="Dismiss error"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </Motion.div>
              )}
            </AnimatePresence>
          </Motion.section>

          {/* 3. IMAGE PREVIEW SECTION */}
          <AnimatePresence>
            {images.length > 0 && (
              <Motion.section
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="rounded-[28px] border border-[#E5DDD0] bg-white p-6 shadow-[0_10px_30px_-18px_rgba(19,56,40,0.14)] sm:p-8 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97736]">
                      Ready for AI Vision
                    </p>
                    <h2 className="font-editorial mt-0.5 text-2xl font-semibold text-[#133828]">
                      Uploaded Photos ({images.length})
                    </h2>
                  </div>

                  <button
                    disabled={busy} onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] px-3.5 py-1.5 text-xs font-medium text-[#5B7064] hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                </div>

                {/* Thumbnails Grid */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {images.map((img) => (
                    <Motion.div
                      layout
                      key={img.id}
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="group relative overflow-hidden rounded-2xl border border-[#E5DDD0] bg-[#FAF8F4] aspect-square"
                    >
                      <img
                        src={img.url}
                        alt={img.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Animated Scanning Laser Beam during analysis */}
                      {loading && (
                        <>
                          <div className="absolute inset-0 bg-[#133828]/30 backdrop-blur-[1px]" />
                          <div className="animate-scan-laser absolute inset-x-2 h-0.5 bg-gradient-to-r from-transparent via-[#E9A16B] to-transparent shadow-[0_0_12px_rgba(233,161,107,1)]" />
                          <div className="absolute inset-x-0 bottom-2 flex justify-center">
                            <span className="rounded-full bg-[#133828]/85 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              Scanning...
                            </span>
                          </div>
                        </>
                      )}

                      {/* Remove Button */}
                      {!busy && (
                        <button
                          onClick={() => removeFile(img.id)}
                          aria-label={`Remove ${img.name}`}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#133828] shadow-md transition-colors hover:bg-red-600 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {/* Source Badge */}
                      <span className="absolute left-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-[#133828]/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                        {img.source === 'camera' ? (
                          <Camera className="h-2.5 w-2.5 text-[#E9A16B]" />
                        ) : (
                          <ImageIcon className="h-2.5 w-2.5 text-[#E9A16B]" />
                        )}
                        {img.source === 'camera' ? 'Camera' : 'Upload'}
                      </span>
                    </Motion.div>
                  ))}

                  {/* Add More Images Tile */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={busy}
                    className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C9D6CE] bg-[#FAF8F4] text-[#5B7064] transition-all hover:border-[#2E8B57] hover:bg-[#F2F9F5] hover:text-[#133828] disabled:opacity-50"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm border border-[#E5DDD0]">
                      <Plus className="h-5 w-5 text-[#2E8B57]" />
                    </span>
                    <span className="text-xs font-semibold">Add More Images</span>
                  </button>
                </div>

                {/* Analyze CTA Row */}
                <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[#EFE9DD] pt-5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#133828] px-8 py-3.5 text-sm font-semibold text-[#F9F6F0] shadow-md transition-all hover:bg-[#1B4D38] active:scale-[0.98] disabled:opacity-70"
                  >
                    <Sparkles
                      className={`h-4 w-4 text-[#E9A16B] ${loading ? 'animate-spin' : ''}`}
                    />
                    {loading ? 'Analyzing Ingredients...' : 'Analyze Ingredients'}
                  </button>
                </div>
              </Motion.section>
            )}
          </AnimatePresence>

          {/* Analysis Error State */}
          <AnimatePresence>
            {analysisError && (
              <Motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-red-200 bg-red-50 p-6 text-red-900 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <h3 className="font-semibold text-sm">Analysis Interrupted</h3>
                    <p className="mt-0.5 text-xs text-red-800">{analysisError}</p>
                  </div>
                </div>
                <button
                  onClick={handleSubmit}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#133828] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1B4D38] transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry Analysis
                </button>
              </Motion.div>
            )}
          </AnimatePresence>

          {/* 4. AI DETECTION RESULTS */}
          <AnimatePresence>
            {hasAnalyzed && !loading && (
              <Motion.section
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-[28px] border border-[#E5DDD0] bg-white p-6 shadow-[0_12px_36px_-18px_rgba(19,56,40,0.16)] sm:p-8 space-y-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2E8B57]">
                      Detection Complete
                    </p>
                    <h2 className="font-editorial mt-1 text-2xl font-semibold text-[#133828] sm:text-3xl">
                      Detected Ingredients ({activeIngredients.length})
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2F9F5] border border-[#2E8B57]/30 px-3.5 py-1.5 text-xs font-semibold text-[#2E8B57]">
                    <Check className="h-3.5 w-3.5" />
                    Tap chips to toggle
                  </span>
                </div>

                {/* Summary Confidence Chips */}
                <div className="flex flex-wrap gap-2.5">
                  {uniqueIngredients.map((item) => {
                    const isRemoved = removedIngredients.includes(item.name);
                    return (
                      <button
                        key={item.name}
                        disabled={busy} aria-pressed={!isRemoved} onClick={() => toggleIngredientChip(item.name)}
                        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                          isRemoved
                            ? 'border-[#E5DDD0] bg-[#FAF8F4] text-[#8C9E93] line-through'
                            : 'border-[#2E8B57]/35 bg-[#F2F9F5] text-[#133828] shadow-sm hover:border-[#D97736]'
                        }`}
                      >
                        <span>{item.name}</span>
                        {item.confidence != null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isRemoved
                              ? 'bg-[#EAE3D7] text-[#8C9E93]'
                              : 'bg-[#2E8B57] text-white'
                          }`}
                        >
                          {item.confidence}%
                        </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Per-Image Recognition Breakdown */}
                <div className="border-t border-[#EFE9DD] pt-6">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5B7064] mb-4">
                    Recognition Breakdown by Photo
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {images.map((img) => (
                      <div
                        key={`res-${img.id}`}
                        className="flex items-center gap-4 rounded-2xl border border-[#E5DDD0] bg-[#FAF8F4] p-3.5"
                      >
                        <img
                          src={img.url}
                          alt={img.name}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover border border-[#E5DDD0]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#133828] mb-2">
                            {img.name}
                          </p>
                          <div className="flex flex-wrap gap-1.5">

                            {img.error ? <span role="alert">{String(img.error)}</span> :
                              !img.detected.length && <span>No ingredients found. Try a clearer photo.</span>}
                            {(img.detected || []).map((d) => (
                              <span
                                key={`${img.id}-${d.name}`}
                                className="rounded-full bg-white border border-[#E5DDD0] px-2.5 py-0.5 text-[11px] font-medium text-[#1C2A22]"
                              >
                                {d.name} {d.confidence != null && <strong>{d.confidence}%</strong>}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Motion.section>
            )}
          </AnimatePresence>

          {/* 5. RECIPE RECOMMENDATIONS */}
          <section className="space-y-8">
            {!hasAnalyzed ? (
              /* Friendly Empty State Before Analysis */
              <div className="rounded-[28px] border border-[#E5DDD0] bg-white px-6 py-14 text-center shadow-sm">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EDE4] text-[#133828]">
                  <Utensils className="h-7 w-7 text-[#D97736]" />
                </div>
                <h2 className="font-editorial text-2xl font-semibold text-[#133828]">
                  Your recipes will appear here
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#5B7064]">
                  Upload or capture a photo of your ingredients above, then click{' '}
                  <strong className="text-[#133828]">Analyze Ingredients</strong> to unlock personalized recommendations.
                </p>
              </div>
            ) : (
              <>

                {refreshing && <p role="status">Updating recipes?</p>}
                {!busy && !analysisError && !recommendedRecipes.length && !additionalRecipes.length && (
                  <p className="rounded-3xl bg-white p-6 text-[#133828]">
                    {!allIngredients.length ? 'Try a clearer photo of your ingredients.' :
                      !activeIngredients.length ? 'Select an ingredient above to see recipes.' : 'No matching recipes found.'}
                  </p>
                )}
                {[
                  { title: 'Top Recommended Recipes', label: 'Best Matches', recipes: recommendedRecipes },
                  { title: 'More Ideas to Explore', label: 'Additional Suggestions', recipes: additionalRecipes },
                ].map(({ title, label, recipes }) => recipes.length > 0 && (
                <div key={title} className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D97736]">
                        {label}
                      </p>
                      <h2 className="font-editorial text-3xl font-semibold text-[#133828]">
                        {title}
                      </h2>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

                    {recipes.map((value, idx) => {
                      const recipe = typeof value === "string" ? { name: value } : value;
                      return (
                      <Motion.div
                        key={recipe.id ?? idx}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.08 }}
                        whileHover={{ y: -4 }}
                        className="group flex flex-col overflow-hidden rounded-[26px] border border-[#E5DDD0] bg-white shadow-[0_12px_32px_-18px_rgba(19,56,40,0.16)]"
                      >
                        <div className="relative h-52 overflow-hidden">

                          <RecipeImage name={recipe.name} ingredients={recipe.ingredients || recipe.matched_ingredients || activeIngredients}
                            imageUrl={recipe.image_url} imageFallbackUrl={recipe.image_fallback_url}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />

                          {recipe.is_veg != null && (
                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#133828] px-3 py-1 text-xs text-white">
                              {recipe.is_veg && <Leaf size={12} />} {recipe.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
                            </span>
                          )}
                          {Number.isFinite(recipe.match_score) && (
                          <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#133828] shadow-sm">
                            {Math.round(recipe.match_score <= 1 ? recipe.match_score * 100 : recipe.match_score)}% Match
                          </span>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            {recipe.cooking_time_minutes && (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-[#5B7064] mb-2">
                              <Clock className="h-3.5 w-3.5 text-[#D97736]" />
                              {recipe.cooking_time_minutes} min
                            </div>
                            )}
                            <h3 className="font-editorial text-xl font-semibold text-[#133828] leading-snug">
                              {recipe.name}
                            </h3>

                            {!!recipe.matched_ingredients?.length && <p className="mt-2 text-xs">Uses: {recipe.matched_ingredients.join(', ')}</p>}
                            {!!recipe.missing_ingredients?.length && <p className="mt-2 text-xs">Add: {recipe.missing_ingredients.join(', ')}</p>}
                          </div>
                          <button onClick={() => goToRecipe(recipe)}
                            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#133828] px-5 py-2.5 text-sm font-semibold text-[#F9F6F0] transition-colors hover:bg-[#1B4D38]"
                          >
                            <Eye className="h-4 w-4 text-[#E9A16B]" />
                            View Recipe
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </Motion.div>
                      );
                    })}
                  </div>
                </div>
                ))}
              </>
            )}
          </section>
        </div>
      </main>

      {/* LIVE CAMERA MODAL */}
      <AnimatePresence>
        {showWebcam && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D2218]/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-[#E5DDD0] bg-white shadow-2xl"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between bg-[#133828] px-6 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <Camera className="h-5 w-5 text-[#E9A16B]" />
                  <h3 className="font-editorial text-lg font-semibold">
                    Live Camera Scanner
                  </h3>
                </div>
                <button
                  onClick={closeWebcam}
                  className="rounded-full p-1.5 text-[#C8DBD0] hover:bg-white/10 hover:text-white transition-colors"
                  aria-label="Close camera"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Viewfinder */}
              <div className="relative aspect-video w-full bg-[#0D2218] overflow-hidden">
                  <video
                    ref={videoRef}
                    playsInline autoPlay onCanPlay={() => setCameraReady(true)}
                    muted
                    className="h-full w-full object-cover"
                  />

                {/* Framing Corners Overlay */}
                <div className="pointer-events-none absolute inset-8 sm:inset-12">
                  <div className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-[#E9A16B]" />
                  <div className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-[#E9A16B]" />
                  <div className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-[#E9A16B]" />
                  <div className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-[#E9A16B]" />
                </div>

                {!cameraReady && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-[#C8DBD0]">
                    Initializing camera...
                  </div>
                )}
              </div>

              {/* Modal Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F9F6F0] px-6 py-4">
                <button
                  onClick={closeWebcam}
                  className="rounded-full border border-[#E5DDD0] bg-white px-5 py-2.5 text-sm font-semibold text-[#133828] hover:bg-[#EFE9DD] transition-colors"
                >
                  Close Camera
                </button>
                <button
                  disabled={!cameraReady} onClick={capturePhoto}
                  className="inline-flex items-center gap-2 rounded-full bg-[#133828] px-7 py-2.5 text-sm font-semibold text-[#F9F6F0] shadow-md hover:bg-[#1B4D38] active:scale-[0.98] transition-all"
                >
                  <Camera className="h-4 w-4 text-[#E9A16B]" />
                  Capture Photo
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-[#E5DDD0] bg-[#F4EFE6] px-5 py-5 text-center text-xs text-[#5B7064] sm:px-8">
        ? 2026 Aahara.AI
      </footer>
    </div>
    </div>
  );
}
