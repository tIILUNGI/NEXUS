export function ResearchEcosystem() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[480px]">
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(52,120,246,0.12),transparent_65%)]" />
      <svg
        viewBox="0 0 480 480"
        className="relative h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nexusLine" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#155EEF" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#3478F6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        <circle
          cx="240"
          cy="240"
          r="170"
          fill="none"
          stroke="#E4E7EC"
          strokeWidth="1"
          className="animate-orbit origin-center"
          strokeDasharray="4 10"
        />
        <circle
          cx="240"
          cy="240"
          r="120"
          fill="none"
          stroke="#E4E7EC"
          strokeWidth="1"
        />
        <circle
          cx="240"
          cy="240"
          r="70"
          fill="none"
          stroke="#D0D5DD"
          strokeWidth="1"
        />

        <g stroke="url(#nexusLine)" strokeWidth="1.25">
          <line x1="240" y1="240" x2="240" y2="70" />
          <line x1="240" y1="240" x2="387" y2="155" />
          <line x1="240" y1="240" x2="387" y2="325" />
          <line x1="240" y1="240" x2="240" y2="410" />
          <line x1="240" y1="240" x2="93" y2="325" />
          <line x1="240" y1="240" x2="93" y2="155" />
        </g>

        <circle cx="240" cy="240" r="28" fill="#071426" />
        <circle cx="240" cy="240" r="18" fill="#155EEF" className="animate-pulse-soft" />
        <text
          x="240"
          y="244"
          textAnchor="middle"
          fill="white"
          fontSize="9"
          fontFamily="var(--font-geist-sans)"
          fontWeight="600"
        >
          CORE
        </text>

        {[
          { x: 240, y: 70, label: "Question" },
          { x: 387, y: 155, label: "Evidence" },
          { x: 387, y: 325, label: "Hypothesis" },
          { x: 240, y: 410, label: "Review" },
          { x: 93, y: 325, label: "Analysis" },
          { x: 93, y: 155, label: "Sources" },
        ].map((node) => (
          <g key={node.label}>
            <circle cx={node.x} cy={node.y} r="22" fill="#FFFFFF" stroke="#E4E7EC" />
            <circle cx={node.x} cy={node.y} r="6" fill="#3478F6" />
            <text
              x={node.x}
              y={node.y + 38}
              textAnchor="middle"
              fill="#667085"
              fontSize="11"
              fontFamily="var(--font-geist-sans)"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
