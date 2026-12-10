"use client"; // Mutfak yuvarlaklarına tıklayınca ilgili filtreli sayfaya geçiş için Client Component

import { useRouter } from "next/navigation"; // Seçilen mutfağa göre /urunler?mutfak=... rotasına gitmek için

// Dünya mutfakları listesi (ikon, ad ve filtre değeri)
const mutfakListesi = [
  { ad: "İtalyan", deger: "Italian", emoji: "🍝" },
  { ad: "Asya", deger: "Asian", emoji: "🥢" },
  { ad: "Meksika", deger: "Mexican", emoji: "🌮" },
  { ad: "Akdeniz", deger: "Mediterranean", emoji: "🥗" },
  { ad: "Hint", deger: "Indian", emoji: "🍛" },
  { ad: "Japon", deger: "Japanese", emoji: "🍣" },
];

export default function MutfakDaireleri() {
  const router = useRouter();

  // Tıklanan mutfağın parametresiyle /urunler sayfasına yönlendirir
  const mutfagaGit = (deger) => {
    router.push(`/urunler?mutfak=${encodeURIComponent(deger)}`);
  };

  return (
    <section className="mb-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-wide text-zinc-700 dark:text-zinc-300">
          🌍 Dünya Mutfakları
        </h2>
        <span className="text-xs text-zinc-400">
          Bir mutfağa tıklayarak tarifleri keşfet
        </span>
      </div>

      {/* Yuvarlak mutfakların sıralandığı alan */}
      <div className="flex flex-wrap items-center justify-start gap-5 py-2">
        {mutfakListesi.map((mutfak) => (
          <button
            key={mutfak.deger}
            type="button"
            onClick={() => mutfagaGit(mutfak.deger)}
            className="group flex flex-col items-center gap-2 focus:outline-none"
          >
            {/* Üzerine gelince yumuşak geçişle hafif büyüyen yuvarlak */}
            <span className="flex h-20 w-20 items-center justify-center rounded-full border border-zinc-200 bg-white text-3xl shadow-sm transition-all duration-200 ease-out group-hover:scale-110 group-hover:border-zinc-900 group-hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:group-hover:border-zinc-100">
              {mutfak.emoji}
            </span>

            <span className="text-xs font-semibold text-zinc-700 transition-colors duration-200 group-hover:text-zinc-950 dark:text-zinc-300 dark:group-hover:text-white">
              {mutfak.ad}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}