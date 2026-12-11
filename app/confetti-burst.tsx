"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

interface ViewportSize {
  width: number;
  height: number;
}

/**
 * Fires a one-shot confetti animation across the viewport when the page loads.
 */
export function ConfettiBurst() {
  const [viewport, setViewport] = useState<ViewportSize | null>(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const updateSize = () => {
      setViewport({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  if (!viewport || isDone) {
    return null;
  }

  return (
    <div className="confetti-layer" aria-hidden="true">
      <Confetti
        width={viewport.width}
        height={viewport.height}
        recycle={false}
        numberOfPieces={250}
        onConfettiComplete={() => setIsDone(true)}
      />
    </div>
  );
}
