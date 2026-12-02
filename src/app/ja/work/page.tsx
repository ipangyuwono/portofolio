import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Work } from "@/components/work";

export default function WorkPage() {
  return (
    <>
      <Header locale="ja" />
      <main id="main" tabIndex={-1} className="outline-none pt-24 min-h-[calc(100svh-4.5rem)]">
        <Work locale="ja" />
      </main>
      <Footer locale="ja" />
    </>
  );
}
