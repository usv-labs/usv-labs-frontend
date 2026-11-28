import { LabIllustration } from "@/components/lab-illustration";

/** Shown while three.js loads, and in the server-rendered HTML. */
export function SceneFallback() {
  return (
    <div className="flex size-full items-center justify-center">
      <LabIllustration className="w-3/5 max-w-[300px] opacity-60" />
    </div>
  );
}
