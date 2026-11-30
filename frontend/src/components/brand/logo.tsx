import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
  markClassName?: string;
  /** full = new horizontal logo asset; mark = N icon only */
  mode?: "full" | "mark";
};

export function NexusMark({ className }: { className?: string }) {
  return (
    // Transparent SVG — avoids the opaque navy square of the raster mark
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/nexus-mark.svg"
      alt="NEXUS"
      width={40}
      height={40}
      className={cn("h-9 w-9 object-contain", className)}
    />
  );
}

export function NexusLogo({
  href = "/",
  showWordmark = true,
  showTagline = false,
  className,
  markClassName,
  mode = "full",
}: LogoProps) {
  const content =
    mode === "full" && showWordmark ? (
      <span className={cn("inline-flex flex-col", className)}>
        <Image
          src="/brand/nexus-logo.png"
          alt="NEXUS"
          width={220}
          height={56}
          className={cn("h-8 w-auto object-contain sm:h-9", markClassName)}
          priority
        />
        {showTagline ? (
          <span className="mt-1 text-[9px] font-medium tracking-[0.28em] text-white/45 uppercase">
            Intelligence. Action. Impact.
          </span>
        ) : null}
      </span>
    ) : (
      <span className={cn("inline-flex items-center gap-3", className)}>
        <NexusMark className={markClassName} />
        {showWordmark ? (
          <span className="text-[15px] font-semibold tracking-[0.22em] text-white">NEXUS</span>
        ) : null}
      </span>
    );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan/60"
    >
      {content}
    </Link>
  );
}

export function NexusWordmarkHero({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Image
        src="/brand/nexus-logo.png"
        alt="NEXUS"
        width={960}
        height={280}
        className="h-auto w-full max-w-xl object-contain drop-shadow-[0_0_40px_rgba(0,212,255,0.25)]"
        priority
      />
    </div>
  );
}
