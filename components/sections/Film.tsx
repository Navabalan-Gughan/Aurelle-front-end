import { FILM } from "@/lib/content";
import Callouts from "../ui/Callouts";

export default function Film() {
  return (
    <section id="film" data-film="film" aria-label="Product film in five scenes" className="pin film [--len:680]">
      <span id="formula" className="absolute top-[calc(.29*(100%-100svh))]" />
      <div className="view">
        {FILM.map((s) => (
          <article key={s.key} className={`shot shot-${s.key}`}>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            {s.key === "design" && <Callouts />}
          </article>
        ))}
        <nav aria-label="Film scenes" className="chapters absolute inset-x-(--pad) bottom-[calc(var(--pad)-12px)] flex gap-3 tall:bottom-3.5 tall:gap-2">
          {FILM.map((s, i) => <a key={s.key} href="#film" data-chapter={i} className="chapter">{s.title.replace("The ", "")}</a>)}
        </nav>
      </div>
    </section>
  );
}
