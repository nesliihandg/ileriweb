"use client"; // Aktif sayfa linki, canlı favori/sepet sayacı ve çıkış işlemi için Client Component

import { useEffect, useState } from "react";
import Link from "next/link"; // Sayfalar arası gezinme için
import { usePathname, useRouter } from "next/navigation"; // Aktif rota ve çıkış yönlendirmesi için
import { createClient } from "@/lib/supabase/client"; // Supabase oturum kapatma için

// Ortak localStorage anahtarları ve senkronizasyon olayı
const FAVORI_KEY = "favori_urun_idler";
const SEPET_KEY = "sepet_urunleri";
const MISAFIR_KEY = "hesabim_misafir_modu";
const VERI_GUNCELLENDI_EVENT = "mutfak_yerel_veri_guncellendi";

// Sabit menü bağlantıları
const menuLinkleri = [
  { href: "/", label: "🏠︎ Ana Sayfa" },
  { href: "/urunler", label: "🍽 Ürünler" },
  { href: "/hesabim", label: "👤 Hesabım" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [favoriSayisi, setFavoriSayisi] = useState(0);
  const [sepetAdedi, setSepetAdedi] = useState(0);

  // Favori ve sepet sayılarını localStorage'dan okuyup menüdeki rozetleri günceller
  useEffect(() => {
    const sayilariGuncelle = () => {
      try {
        const fav = JSON.parse(localStorage.getItem(FAVORI_KEY) || "[]");
        setFavoriSayisi(Array.isArray(fav) ? fav.length : 0);

        const sep = JSON.parse(localStorage.getItem(SEPET_KEY) || "[]");
        const adet = Array.isArray(sep)
          ? sep.reduce((t, i) => t + (Number(i?.adet) || 0), 0)
          : 0;
        setSepetAdedi(adet);
      } catch (err) {
        console.error(err);
      }
    };

    sayilariGuncelle();
    window.addEventListener("storage", sayilariGuncelle);
    window.addEventListener(VERI_GUNCELLENDI_EVENT, sayilariGuncelle);

    return () => {
      window.removeEventListener("storage", sayilariGuncelle);
      window.removeEventListener(VERI_GUNCELLENDI_EVENT, sayilariGuncelle);
    };
  }, [pathname]);

  // Misafir bayrağını temizleyip oturumu kapatır ve /cikis sayfasına yönlendirir
  const handleCikis = async (e) => {
    e.preventDefault();
    try {
      localStorage.removeItem(MISAFIR_KEY);
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error(err);
    } finally {
      router.push("/cikis");
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        {/* Neslihan - Zeynep - Muti baş harflerinden oluşan sade NZM logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-xs font-extrabold tracking-wider text-white dark:bg-zinc-100 dark:text-zinc-900">
            NZM
          </span>
          <span className="text-base font-bold tracking-tight">NZM Kitchen</span>
        </Link>

        {/* Menü linkleri, canlı favori/sepet sayaçları ve çıkış butonu */}
        <nav aria-label="Ana menü" className="flex flex-wrap items-center gap-2">
          {menuLinkleri.map((item) => {
            const aktif =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  aktif
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/favoriler"
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              pathname === "/favoriler"
                ? "bg-rose-600 text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            ★ Favoriler ({favoriSayisi})
          </Link>

          <Link
            href="/sepet"
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              pathname === "/sepet"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            🛒 Sepet ({sepetAdedi})
          </Link>

          <Link
            href="/cikis"
            onClick={handleCikis}
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            ⏻ Çıkış
          </Link>
        </nav>
      </div>
    </header>
  );
}