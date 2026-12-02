import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Others } from "@/components/others";

export default function OthersPage() {
  return (
    <>
      <Header locale="ja" />
      <main id="main" tabIndex={-1} className="outline-none">
        <Others locale="ja" />
      </main>
      <Footer locale="ja" />
    </>
  );
}