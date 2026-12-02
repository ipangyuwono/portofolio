import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export default function ContactPage() {
  return (
    <>
      <Header locale="en" />
      <main id="main" tabIndex={-1} className="outline-none pt-24 min-h-[calc(100svh-4.5rem)]">
        <Contact locale="en" />
      </main>
      <Footer locale="en" />
    </>
  );
}
