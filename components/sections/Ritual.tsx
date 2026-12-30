import { RITUAL } from "@/lib/content";

export default function Ritual() {
  return (
    <section id="ritual" data-film="ritual" aria-label="How to apply, in three steps" className="pin ritual text-ink [--len:420] nogl:text-ivory">
      <div className="view">
        {RITUAL.map((s, i) => (
          <article key={s.title} className="shot shot-ritual">
            <b className="mb-3.5 block font-display text-[clamp(2rem,3vw,3rem)] leading-none font-normal text-[#8a5520] tall:mb-2 nogl:text-champagne">{i + 1}</b>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
