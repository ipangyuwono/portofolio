import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export default function ContactPage() {
  return (
    <>
      <Header locale="ja" />
      <main id="main" tabIndex={-1} className="outline-none pt-24 min-h-[calc(100svh-4.5rem)]">
        <Contact locale="ja" />
      </main>
      <Footer locale="ja" />
    </>
  );
}
