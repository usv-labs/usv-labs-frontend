import { ChevronRight } from "lucide-react";

import type { Laboratory } from "@/lib/types";

// Header gradients from the prototype cards; picked per building so all labs
// in the same building share a color.
const HEADER_GRADIENTS = [
  "from-[#dd323f] to-[#f2967a]",
  "from-[#1c1c1c] to-[#4a4a4a]",
  "from-[#3b5b9a] to-[#7d9fd4]",
  "from-[#3d7a5a] to-[#8cc4a2]",
  "from-[#7a3f78] to-[#c98bc4]",
  "from-[#b06a0e] to-[#f2b544]",
];

function gradientFor(building: string) {
  let hash = 0;
  for (const char of building) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return HEADER_GRADIENTS[hash % HEADER_GRADIENTS.length];
}

/** "08:00:00" → "08:00" */
const hhmm = (time: string) => time.slice(0, 5);

function Monitor() {
  return (
    <svg viewBox="0 0 80 50" className="w-14 text-white" aria-hidden>
      <rect
        x="16"
        y="2"
        width="48"
        height="32"
        rx="3"
        fill="currentColor"
        fillOpacity="0.3"
        stroke="currentColor"
        strokeWidth="4"
      />
      <rect x="36" y="34" width="8" height="8" fill="currentColor" />
      <rect x="0" y="44" width="80" height="5" fill="currentColor" />
    </svg>
  );
}

export function LaboratoryCard({ laboratory }: { laboratory: Laboratory }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-card shadow-sm ring-1 ring-black/5">
      <div
        className={`relative h-32 bg-linear-to-br ${gradientFor(laboratory.building)}`}
      >
        <p className="absolute top-3 right-5 heading-display text-5xl text-white">
          {laboratory.code}
        </p>
        <div className="absolute inset-x-0 bottom-0 h-8 bg-white/10" />
        <div className="absolute inset-x-5 bottom-7 flex justify-between">
          <Monitor />
          <Monitor />
          <Monitor />
          <Monitor />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-5">
        <p className="eyebrow">
          {laboratory.code} · {laboratory.building}
        </p>
        <div className="flex items-start justify-between gap-4">
          <h2 className="heading-display text-xl leading-tight">
            {laboratory.name}
          </h2>
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-ink-foreground opacity-40"
            title="Detaliile laboratorului vor fi disponibile în curând"
            aria-hidden
          >
            <ChevronRight className="size-5" />
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          {laboratory.capacity} locuri · Program {hhmm(laboratory.open_time)} –{" "}
          {hhmm(laboratory.close_time)}
        </p>
        {laboratory.description && (
          <p className="mt-3 line-clamp-2 text-sm">{laboratory.description}</p>
        )}
      </div>
    </article>
  );
}
