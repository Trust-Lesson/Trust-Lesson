"use client";

import { useEffect, useRef, useState } from "react";

export default function HeroVideoBackground() {
  const videoRef = useRef(null);
  const [phase, setPhase] = useState("video"); // "video" | "purple-wipe" | "image"
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ||
      navigator.connection?.saveData;
    if (isReduced) {
      setReducedMotion(true);
      setPhase("image");
      return;
    }

    // Smooth loop: when showing background2.png, transition back to video after 6s
    if (phase === "image") {
      const timer = setTimeout(() => {
        setPhase("purple-wipe");
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.currentTime = 0;
            videoRef.current.play().catch(() => {});
          }
          setPhase("video");
        }, 550);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  const handleVideoEnded = () => {
    setPhase("purple-wipe");
    setTimeout(() => {
      setPhase("image");
    }, 550);
  };

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none bg-[#0f0a24]">
      {/* Layer 1: background2.png (shown during & after purple transition, and as lightweight mobile fallback) */}
      <div
        className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700 will-change-[opacity] ${
          phase === "image" ? "opacity-100" : "opacity-0"
        }`}
        style={{ backgroundImage: "url('/background2.png')" }}
      />

      {/* Layer 2: Trust Lesson.webm (GPU-composited, lightweight preload for Android mobile) */}
      {!reducedMotion && (
        <video
          ref={videoRef}
          src="/Trust Lesson.webm"
          poster="/background2.png"
          autoPlay
          muted
          playsInline
          preload="metadata"
          onEnded={handleVideoEnded}
          onError={() => setPhase("image")}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 will-change-[opacity] ${
            phase === "video" ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Layer 3: Purple Transition Pulse between Video & background2.png */}
      <div
        className={`absolute inset-0 bg-gradient-to-br from-purple-700/80 via-violet-800/75 to-indigo-950/85 transition-opacity duration-500 will-change-[opacity] ${
          phase === "purple-wipe" ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Legibility Overlays: Clean Purple-Slate vignette so text never clashes */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0f0a24]/80 via-[#0f0a24]/45 to-[#0f0a24]/90 md:hidden" />
      <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#0f0a24]/95 via-[#0f0a24]/70 to-transparent lg:w-[68%]" />
      <div className="hidden md:block absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0f0a24] to-transparent" />
    </div>
  );
}
