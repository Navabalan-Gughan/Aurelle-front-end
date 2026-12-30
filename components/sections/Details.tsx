import { DETAILS } from "@/lib/content";

export default function Details() {
  return (
    <section id="product" data-scene="details" aria-labelledby="detTitle" className="pin details text-ink [--len:150] nogl:text-ivory">
      <div className="view flex items-center tall:items-end">
        <div className="w-[min(500px,37vw)] tall:w-full">
          <h2 id="detTitle" className="mb-[clamp(24px,5vh,48px)] max-w-[5.4em] text-[clamp(2.7rem,5vw,5.2rem)] tall:mb-3.5 tall:max-w-none tall:text-[clamp(2.4rem,10vw,4.4rem)] squat:mb-2 squat:text-[2rem]">The Radiance Serum</h2>
          <dl>
            {DETAILS.map(([term, text]) => (
              <div key={term} className="grid grid-cols-[7.4em_1fr] gap-4 border-t border-ink/24 py-3.5 tall:grid-cols-[5em_1fr] tall:gap-3 tall:py-2 tall:text-[16px] tall:leading-[1.4] squat:py-[5px] squat:text-[14px] nogl:border-ivory/25">
                <dt className="text-[#6d4a29] nogl:text-champagne">{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
