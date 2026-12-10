"use client";

import Link from "next/link";
import Image from "next/image";

export function urunFiyatiGetir(urun) {
  if (!urun) return 60;

  const ham =
    urun.price ?? urun.fiyat ?? urun.ucret ?? urun.tutar ?? urun.amount;

  if (
    ham !== undefined &&
    ham !== null &&
    String(ham).trim() !== "" &&
    !Number.isNaN(Number(ham))
  ) {
    return Number(ham);
  }

  const idSayi = Number(urun.id);
  if (!Number.isNaN(idSayi) && idSayi > 0) {
    return 45 + ((idSayi * 15) % 180);
  }

  const kaloriSayi = Number(urun.caloriesPerServing ?? urun.kalori);
  if (!Number.isNaN(kaloriSayi) && kaloriSayi > 0) {
    return Math.max(35, Math.round(kaloriSayi / 4));
  }

  return 65;
}

export default function UrunKarti({
  urun,
  favoriMi = false,
  sepetAdedi = 0,
  onFavoriToggle,
  onSepeteEkle,
}) {
  if (!urun) return null;

  const gorsel = urun.image || urun.gorsel_url || urun.resim || "";
  const baslik = urun.name || urun.ad || "Ürün Adı";
  const fiyat = urunFiyatiGetir(urun);

  return (
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-3 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
        {gorsel ? (
          <Image
            src={gorsel}
            alt={baslik}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="h-full w-full object-cover transition duration-300 hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
            🖼️ Görsel yok
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {baslik}
        </p>
        <span className="shrink-0 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
          {fiyat} ₺
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span>👤 {urun.servings ?? urun.kisi ?? 4}</span>
        <span>⏱️ {urun.prepTimeMinutes ?? urun.hazirlik ?? 20}dk</span>
        <span>🍳 {urun.cookTimeMinutes ?? urun.pisirme ?? 15}dk</span>
        <span className="font-medium text-amber-500">
          ★ {urun.rating ?? urun.puan ?? "4.6"}
        </span>
      </div>

      <Link
        href={`/urunler/${urun.id}`}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-zinc-300 bg-white py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
      >
        <span>📖</span>
        <span>Tarifi İncele</span>
      </Link>

      <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <button
          type="button"
          onClick={() => onFavoriToggle?.(urun.id)}
          className={`flex items-center gap-1 transition ${
            favoriMi ? "font-semibold text-rose-600" : "hover:text-rose-600"
          }`}
        >
          <span>{favoriMi ? "❤️" : "♡"}</span>
          <span>{favoriMi ? "Favoride" : "Favorilere Ekle"}</span>
        </button>

        <button
          type="button"
          onClick={() => onSepeteEkle?.(urun)}
          className="flex items-center gap-1 font-medium transition hover:text-zinc-900 dark:hover:text-white"
        >
          <span>🛒</span>
          <span>{sepetAdedi > 0 ? `Sepette (${sepetAdedi})` : "Sepete Ekle"}</span>
        </button>
      </div>
    </article>
  );
}