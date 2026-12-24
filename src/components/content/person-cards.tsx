import { PERSON_GROUPS } from "@/data/personalities";

/** Short profiles: the ten promised Paradise, the Mothers of the Believers, the imams. */
export function PersonCards() {
  return (
    <div className="space-y-8">
      <nav aria-label="জীবনীর বিভাগ" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {PERSON_GROUPS.map((g) => <a key={g.id} href={`#${g.id}`} className="whitespace-nowrap rounded-full border bg-card px-4 py-1.5 text-sm font-semibold text-[#0d3550] hover:border-primary">{g.title}</a>)}
      </nav>
      {PERSON_GROUPS.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-24">
          <h2 id={`${g.id}-h`} className="text-xl font-bold text-[#0d3550]">{g.title}</h2>
          <p className="mb-4 text-[14px] text-muted-foreground">{g.about}</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {g.people.map((p) => (
              <li key={p.name} className="surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-bold leading-snug text-[#0d3550]">{p.name}</h3>
                    <p className="text-[13.5px] font-semibold text-[#b07d22]">{p.title}</p>
                  </div>
                  <p lang="ar" dir="rtl" className="shrink-0 font-arabic text-[length:calc(18px*var(--ar-k,1))] leading-tight text-primary">{p.ar}</p>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-foreground/85">{p.text}</p>
                {p.years && <p className="mt-2 inline-block rounded-full bg-[#e7f3fa] px-2.5 py-0.5 text-[12.5px] font-semibold text-primary">{p.years}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
