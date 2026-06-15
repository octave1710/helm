import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { UploadFlow } from "@/components/try/UploadFlow";

export const metadata = {
  title: "Try Helm on your data",
};

export default function TryPage() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <UploadFlow />
      </main>
      <Footer />
    </div>
  );
}
