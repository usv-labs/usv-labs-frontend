import { Button } from "@/components/ui/button";

// Placeholder landing page until the real pages from the Figma prototype land.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <p className="text-sm font-medium text-muted-foreground">
        Universitatea „Ștefan cel Mare” din Suceava
      </p>
      <h1 className="font-heading text-4xl font-semibold tracking-tight">
        Research Resource Manager
      </h1>
      <p className="max-w-md text-muted-foreground">
        Rezervarea laboratoarelor USV, simplu și centralizat.
      </p>
      <Button size="lg">Vezi laboratoarele</Button>
    </main>
  );
}
