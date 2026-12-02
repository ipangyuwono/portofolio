import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Showcase } from "@/components/showcase";

export default function ShowcasePage() {
  return (
    <>
      <Header locale="id" />
      <main id="main" tabIndex={-1} className="outline-none">
        <Showcase locale="id" />
      </main>
      <Footer locale="id" />
    </>
  );
}