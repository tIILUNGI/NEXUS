"use client";

import { useI18n } from "@/i18n/provider";

const NODE_STYLES = [
  {
    x: "15%",
    y: "18%",
    rotate: "-6deg",
    size: "px-4 py-2 text-[11px]",
    glow: "rgba(0,212,255,0.22)",
  },
  {
    x: "82%",
    y: "14%",
    rotate: "5deg",
    size: "px-4 py-2 text-[11px]",
    glow: "rgba(21,94,239,0.22)",
  },
  {
    x: "86%",
    y: "54%",
    rotate: "-4deg",
    size: "px-5 py-2.5 text-xs",
    glow: "rgba(0,212,255,0.18)",
  },
  {
    x: "68%",
    y: "84%",
    rotate: "7deg",
    size: "px-4 py-2 text-[11px]",
    glow: "rgba(56,189,248,0.2)",
  },
  {
    x: "20%",
    y: "80%",
    rotate: "-5deg",
    size: "px-4 py-2 text-[11px]",
    glow: "rgba(21,94,239,0.2)",
  },
  {
    x: "8%",
    y: "48%",
    rotate: "4deg",
    size: "px-5 py-2.5 text-xs",
    glow: "rgba(0,212,255,0.2)",
  },
];

export function HeroConstellation() {
  const { t } = useI18n();

  const nodes = [
    t.nodes.research,
    t.nodes.evidence,
    t.nodes.hypothesis,
    t.nodes.analysis,
    t.nodes.critique,
    t.nodes.synthesis,
  ];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px]">
      <div className="absolute inset-[10%] rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(0,212,255,0.22),transparent_30%),radial-gradient(circle_at_70%_68%,rgba(21,94,239,0.28),transparent_38%),radial-gradient(circle,rgba(7,20,38,0),rgba(2,6,23,0.35)_72%)]" />
      <div className="nexus-grid absolute inset-0 opacity-30" />

      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" aria-hidden>
        <defs>
          <linearGradient id="beamA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00D4FF" stopOpacity="0" />
            <stop offset="45%" stopColor="#00D4FF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0047FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beamB" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#155EEF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <circle cx="50" cy="50" r="28" fill="none" stroke="rgba(0,212,255,0.14)" strokeWidth="0.35" />
        <circle
          cx="50"
          cy="50"
          r="38"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="0.3"
          strokeDasharray="1.5 2.2"
        />

        {NODE_STYLES.map((node, i) => {
          const x = parseFloat(node.x);
          const y = parseFloat(node.y);
          const next = NODE_STYLES[(i + 1) % NODE_STYLES.length];
          return (
            <g key={i}>
              <line
                x1={x}
                y1={y}
                x2={50}
                y2={50}
                stroke={i % 2 === 0 ? "url(#beamA)" : "url(#beamB)"}
                strokeWidth="0.45"
                className="animate-pulse-line"
                style={{ animationDelay: `${i * 0.25}s` }}
              />
              <line
                x1={x}
                y1={y}
                x2={parseFloat(next.x)}
                y2={parseFloat(next.y)}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="0.22"
              />
              <circle cx={x} cy={y} r="0.9" fill="#00D4FF" opacity="0.9" />
            </g>
          );
        })}
      </svg>

      <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        <div className="relative flex h-36 w-36 items-center justify-center sm:h-44 sm:w-44">
          <div className="absolute inset-0 animate-orbit rounded-full border border-cyan/20" />
          <div
            className="absolute inset-3 animate-orbit rounded-full border border-dashed border-white/10"
            style={{ animationDirection: "reverse", animationDuration: "16s" }}
          />
          <div className="absolute inset-6 rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(0,212,255,0.35),rgba(7,20,38,0.95)_65%)] shadow-[0_0_50px_rgba(0,212,255,0.18)]" />
          <div className="relative flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/nexus-mark.svg"
              alt=""
              aria-hidden
              className="h-12 w-12 object-contain drop-shadow-[0_0_18px_rgba(0,212,255,0.45)] sm:h-14 sm:w-14"
            />
            <span className="mt-2 text-[10px] font-semibold uppercase tracking-[0.34em] text-cyan/90">
              Nexus
            </span>
          </div>
        </div>
      </div>

      {nodes.map((label, i) => {
        const style = NODE_STYLES[i];
        return (
          <div
            key={label}
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: style.x, top: style.y }}
            translate="no"
          >
            <div
              className={`animate-fade-up rounded-2xl border border-white/12 bg-[#071426]/75 font-medium tracking-wide text-white/90 shadow-[0_12px_30px_rgba(2,6,23,0.45)] backdrop-blur-md ${style.size}`}
              style={{
                animationDelay: `${i * 90}ms`,
                transform: `rotate(${style.rotate})`,
                boxShadow: `0 12px 30px rgba(2,6,23,0.45), 0 0 0 1px rgba(255,255,255,0.03), 0 0 28px ${style.glow}`,
              }}
              suppressHydrationWarning
            >
              <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-cyan align-middle shadow-[0_0_10px_#00D4FF]" />
              {label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
