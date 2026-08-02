"use client";

// PROTOTYPE ONLY — floating variant switcher. Never ships to production.

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function PrototypeSwitcher({
  variants,
  current,
}: {
  variants: { key: string; label: string }[];
  current: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const index = Math.max(0, variants.findIndex((v) => v.key === current));

  function go(delta: number) {
    const next = variants[(index + delta + variants.length) % variants.length];
    const params = new URLSearchParams(searchParams.toString());
    params.set("variant", next.key);
    router.replace(`?${params.toString()}`);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      if (target?.isContentEditable) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "8px 14px",
        borderRadius: 999,
        background: "#1d2021",
        color: "#fbf1c7",
        boxShadow: "0 4px 20px rgba(0,0,0,0.5)",
        fontFamily: "monospace",
        fontSize: 13,
      }}
    >
      <button onClick={() => go(-1)} style={btnStyle} aria-label="Previous variant">
        ←
      </button>
      <span>
        {variants[index]?.key} — {variants[index]?.label}
      </span>
      <button onClick={() => go(1)} style={btnStyle} aria-label="Next variant">
        →
      </button>
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  background: "#fe8019",
  color: "#1d2021",
  border: "none",
  borderRadius: "50%",
  width: 24,
  height: 24,
  cursor: "pointer",
  fontWeight: "bold",
};
