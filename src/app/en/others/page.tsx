import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Others } from "@/components/others";

export default function OthersPage() {
  return (
    <>
      <Header locale="en" />
      <main id="main" tabIndex={-1} className="outline-none">
        <Others locale="en" />
      </main>
      <Footer locale="en" />
    </>
  );
}