import Experience from "@/components/Experience";
import Nav from "@/components/ui/Nav";
import Cursor from "@/components/ui/Cursor";
import Footer from "@/components/ui/Footer";
import Hero from "@/components/sections/Hero";
import Viewer from "@/components/sections/Viewer";
import Reveal from "@/components/sections/Reveal";
import Ingredients from "@/components/sections/Ingredients";
import Film from "@/components/sections/Film";
import Details from "@/components/sections/Details";
import Ritual from "@/components/sections/Ritual";
import Gallery from "@/components/sections/Gallery";
import Finale from "@/components/sections/Finale";

export default function Page() {
  return (
    <>
      <a href="#main" className="fixed -top-15 left-3 z-20 bg-ivory px-4 py-2.5 text-ink focus:top-3">Skip to content</a>
      <noscript><style>{"[data-intro]{opacity:1!important}"}</style></noscript>
      <Experience />
      <Nav />
      <main id="main" className="relative z-1">
        <Hero />
        <Viewer />
        <Reveal />
        <Ingredients />
        <Film />
        <Details />
        <Ritual />
        <Gallery />
        <Finale />
      </main>
      <Footer />
      <Cursor />
    </>
  );
}
