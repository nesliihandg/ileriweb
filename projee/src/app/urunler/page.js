import { createClient } from "@/lib/supabase/client"; // Supabase 'urunler' tablosundan veri çekmek için
import UrunlerListesi from "@/components/UrunlerListesi"; // Filtre, sıralama ve kart listesi bileşeni

export default async function UrunlerSayfasi({ searchParams }) {
  // URL sorgu parametrelerini okur (örneğin ?arama= veya ?mutfak=)
  const params = (await searchParams) || {};
  const supabase = createClient();

  // Ürünleri tek seferde çeker
  const { data } = await supabase.from("urunler").select("*");
  const urunler = Array.isArray(data) ? data : [];

  return (
    <main>
      <UrunlerListesi
        ilkUrunler={urunler}
        initialArama={params.arama || ""}
        initialMutfak={params.mutfak || ""}
      />
    </main>
  );
}