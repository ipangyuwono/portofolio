import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Showcase } from "@/components/showcase";

export default function ShowcasePage() {
  return (
    <>
      <Header locale="en" />
      <main id="main" tabIndex={-1} className="outline-none">
        <Showcase locale="en" />
      </main>
      <Footer locale="en" />
    </>
  );
}