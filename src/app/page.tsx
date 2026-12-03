import Link from "next/link";

import { CampusView } from "@/components/campus/campus-view";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

const FACTS = [
  { value: "30 min", label: "Un interval de rezervare" },
  { value: "0", label: "Rezervări suprapuse" },
  { value: "24 h", label: "Pentru anulare fără penalizare" },
  { value: "1", label: "Calendar pentru toată universitatea" },
];

// Landing page (prototype 00 – pagina publică)
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 pt-10 pb-12 sm:px-10 lg:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-[1fr_600px]">
          <div>
            <p className="animate-enter eyebrow">
              Universitatea „Ștefan cel Mare” din Suceava
            </p>
            <h1 className="mt-4 animate-enter heading-display text-6xl delay-100 sm:text-7xl xl:text-[7rem]">
              Rezervă.
              <br />
              Lucrează.
              <br />
              <span className="text-brand">Inovează.</span>
            </h1>
            <p className="mt-8 max-w-lg animate-enter text-lg leading-relaxed text-muted-foreground delay-200">
              Toate laboratoarele universității într-un singur calendar. Vezi
              disponibilitatea în timp real și rezervă în câteva secunde.
            </p>
            <div className="mt-8 flex animate-enter flex-wrap gap-4 delay-300">
              <Button
                variant="brand"
                size="pill"
                render={<Link href="/login" />}
                nativeButton={false}
              >
                Continuă cu contul USV
              </Button>
              <Button
                variant="outline-ink"
                size="pill"
                render={<Link href="/labs" />}
                nativeButton={false}
              >
                Vezi laboratoarele
              </Button>
            </div>
          </div>

          <div className="relative flex min-h-[420px] animate-enter flex-col justify-between overflow-hidden rounded-xl bg-[#2a2a2a] p-8 text-white delay-200 sm:min-h-[520px]">
            <CampusView className="absolute inset-0" />
            <p className="pointer-events-none relative eyebrow">Scenă 3D</p>
            <div className="pointer-events-none relative">
              <p className="heading-display text-3xl sm:text-4xl">
                Campusul USV
              </p>
              <p className="mt-2 text-sm text-white/60">
                <span className="hidden sm:inline">Rotește cu mouse-ul · </span>
                Punctele roșii au laboratoare
              </p>
            </div>
          </div>
        </section>

        <section
          id="despre"
          aria-label="Pe scurt"
          className="mt-14 grid animate-enter grid-cols-2 gap-y-8 border-t-4 border-foreground pt-6 delay-500 lg:grid-cols-4"
        >
          {FACTS.map((fact, index) => (
            <div key={fact.label}>
              <p
                className={`heading-display text-4xl sm:text-5xl ${index === 0 ? "text-brand" : ""}`}
              >
                {fact.value}
              </p>
              <p className="mt-3 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                {fact.label}
              </p>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}
