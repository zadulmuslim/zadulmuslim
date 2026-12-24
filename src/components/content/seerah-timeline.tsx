import { ERA_LABEL, SEERAH_TIMELINE } from "@/data/seerah-timeline";

/** The Prophet's ﷺ life at a glance, grouped into before prophethood, Makkah and Madinah. */
export function SeerahTimeline() {
  const eras = Object.keys(ERA_LABEL) as (keyof typeof ERA_LABEL)[];
  return (
    <section aria-labelledby="timeline" className="mt-2">
      <h2 id="timeline" className="mb-1 text-xl font-bold text-[#0d3550]">এক নজরে নবীজীবন</h2>
      <p className="mb-4 text-[14px] text-muted-foreground">জন্ম থেকে ইন্তেকাল পর্যন্ত প্রধান ঘটনাগুলো, সময় অনুযায়ী।</p>
      <div className="space-y-6">
        {eras.map((era) => (
          <div key={era}>
            <p className="mb-3 inline-block rounded-full bg-[#fbf3e2] px-3.5 py-1 text-[14px] font-bold text-[#7a520f]">{ERA_LABEL[era]}</p>
            <ol className="relative space-y-3 border-l-2 border-[#e6b740]/50 pl-5 sm:pl-6">
              {SEERAH_TIMELINE.filter((e) => e.era === era).map((e) => (
                <li key={e.title} className="relative">
                  <span className="absolute -left-[27px] top-4 size-3 rounded-full bg-primary ring-4 ring-[#eef1f3] sm:-left-[31px]" aria-hidden />
                  <div className="surface p-4">
                    <p className="text-[13px] font-semibold text-[#b07d22]">{e.when}</p>
                    <h3 className="text-[17px] font-bold text-[#0d3550]">{e.title}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-foreground/85">{e.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
