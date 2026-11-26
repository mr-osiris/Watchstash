"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { Brand } from "@/components/brand";

const TOTAL_MS = 2000;

export function SplashScreen() {
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setMounted(false), TOTAL_MS);
    return () => clearTimeout(t);
  }, []);

  if (!mounted) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-[var(--paper)] text-[var(--ink)]"
      style={{
        animation: `watchstash-splash-fade ${TOTAL_MS}ms ease-in-out forwards`,
      }}
    >
      <div
        className="flex flex-col items-center gap-3"
        style={{
          animation: `watchstash-splash-pop ${TOTAL_MS}ms ease-out forwards`,
        }}
      >
        <div className="brutal-shadow">
          <Logo size={64} />
        </div>
        <h1 className="text-2xl font-black uppercase tracking-tight text-[var(--ink)]">
          Welcome to <Brand on="paper" />
        </h1>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ink)] opacity-75">
          Your personal stash of videos
        </span>
        <span className="font-mono text-[10px] font-bold uppercase text-[var(--ink)] opacity-50">
          Loading…
        </span>
      </div>
    </div>
  );
}
