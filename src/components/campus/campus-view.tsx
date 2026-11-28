"use client";

import dynamic from "next/dynamic";

import { SceneFallback } from "@/components/campus/scene-fallback";

// three.js needs the browser (WebGL), so the scene is client-only and
// loaded on demand, keeping it out of the other pages' bundles
const CampusScene = dynamic(
  () =>
    import("@/components/campus/campus-scene").then(
      (module) => module.CampusScene,
    ),
  { ssr: false, loading: SceneFallback },
);

/** The 3D campus card content; the only "use client" file of the feature. */
export function CampusView({ className }: { className?: string }) {
  return <CampusScene className={className} />;
}
