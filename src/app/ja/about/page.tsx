import { About } from "@/components/about";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export default function AboutPage() {
  return (
    <>
      <Header locale="ja" />
      <main id="main" tabIndex={-1} className="outline-none pt-24 min-h-[calc(100svh-4.5rem)]">
        <About locale="ja" />
      </main>
      <Footer locale="ja" />
    </>
  );
}
