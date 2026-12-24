"use client";

import { useEffect, useState } from "react";
import Snowfall from "react-snowfall";

export default function LandingSnowfall() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return;

    const updateCount = () => {
      setCount(window.innerWidth < 768 ? 35 : 80);
    };
    updateCount();
    window.addEventListener("resize", updateCount);
    return () => window.removeEventListener("resize", updateCount);
  }, []);

  if (!count) return null;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none" aria-hidden="true">
      <Snowfall
        snowflakeCount={count}
        color="rgba(233, 213, 255, 0.78)"
        radius={[0.8, 2.8]}
        speed={[0.4, 1.6]}
        wind={[-0.3, 0.6]}
      />
    </div>
  );
}
