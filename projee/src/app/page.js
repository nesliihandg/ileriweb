import Link from "next/link"; // Tüm tarifler sayfasına geçiş için
import { createClient } from "@/lib/supabase/client"; // Supabase 'urunler' tablosundan vitrin verisi çekmek için
import MutfakDaireleri from "@/components/MutfakDaireleri"; // Yuvarlak dünya mutfakları şeridi
import UrunKarti from "@/components/UrunKarti"; // Ortak ürün/tarif kartı

export default async function AnaSayfa() {
  const supabase = createClient();

  // Anasayfayı yormamak için vitrinde ilk 6 ürünü gösterir
  const { data } = await supabase.from("urunler").select("*").limit(6);
  const vitrinUrunler = Array.isArray(data) ? data : [];

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      {/* Sade tek satırlık üst başlık ve tüm tarifler linki */}
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
  <div>
    <h1 className="text-3xl font-bold tracking-tight">🍽️ Ürünler</h1>
    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
      Hızlı tarfiler, dengeli porsiyonlar, keyifli yemekler. NZM Kitchen ile mutfakta harikalar yaratın!
    </p>
  </div>
  <Link
    href="/urunler"
    className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
  >
    Tüm Tarifleri Gör →
  </Link>
</div>
      {/* Yuvarlak dünya mutfakları */}
      <MutfakDaireleri />

      {/* Öne çıkan tarif/ürün kartları */}
      <section>
        <h2 className="mb-4 text-sm font-bold tracking-wide text-zinc-700 dark:text-zinc-300">
          ✨ Öne Çıkanlar
        </h2>

        {vitrinUrunler.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {vitrinUrunler.map((urun) => (
              <UrunKarti key={urun.id} urun={urun} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900">
            Henüz görüntülenecek tarif bulunamadı.
          </div>
        )}
      </section>
    </main>
  );
}