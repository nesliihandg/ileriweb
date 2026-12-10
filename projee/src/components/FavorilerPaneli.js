"use client"; // localStorage okuma/yazma ve buton etkileşimleri için Client Component

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link"; // Tarifler sayfasına yönlendirme için
import { createClient } from "@/lib/supabase/client"; // Supabase 'urunler' tablosundan verileri çekmek için
import UrunKarti from "./UrunKarti"; // Ortak ürün kartı bileşeni

// Tüm bileşenlerde ortak kullanılan localStorage anahtarları ve olay adı
const FAVORI_KEY = "favori_urun_idler";
const SEPET_KEY = "sepet_urunleri";
const VERI_GUNCELLENDI_EVENT = "mutfak_yerel_veri_guncellendi";

// localStorage'dan güvenli dizi okuma yardımcısı
function guvenliOku(key) {
  if (typeof window === "undefined") return [];
  try {
    const ham = window.localStorage.getItem(key);
    const parsed = ham ? JSON.parse(ham) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// localStorage'a yazıp Navbar ve diğer bileşenlere haber veren yardımcı
function guvenliYaz(key, deger) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(deger));
    window.dispatchEvent(new Event(VERI_GUNCELLENDI_EVENT));
  } catch (err) {
    console.error(err);
  }
}

export default function FavorilerPaneli() {
  const [tumUrunler, setTumUrunler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [favoriIdler, setFavoriIdler] = useState([]);
  const [sepet, setSepet] = useState([]);
  const [bildirim, setBildirim] = useState("");
  const bildirimRef = useRef(null);

  // Sağ altta kısa süreli bildirim gösterir
  const uyariGoster = (mesaj) => {
    setBildirim(mesaj);
    if (bildirimRef.current) clearTimeout(bildirimRef.current);
    bildirimRef.current = setTimeout(() => setBildirim(""), 2200);
  };

  // İlk açılışta favori/sepet verilerini ve Supabase ürün listesini getirir
  useEffect(() => {
    const senkronizeEt = () => {
      setFavoriIdler(guvenliOku(FAVORI_KEY));
      setSepet(guvenliOku(SEPET_KEY));
    };

    senkronizeEt();
    window.addEventListener("storage", senkronizeEt);
    window.addEventListener(VERI_GUNCELLENDI_EVENT, senkronizeEt);

    createClient()
      .from("urunler")
      .select("*")
      .then(({ data }) => {
        setTumUrunler(Array.isArray(data) ? data : []);
        setYukleniyor(false);
      });

    return () => {
      window.removeEventListener("storage", senkronizeEt);
      window.removeEventListener(VERI_GUNCELLENDI_EVENT, senkronizeEt);
      if (bildirimRef.current) clearTimeout(bildirimRef.current);
    };
  }, []);

  // ID tip uyuşmazlığını ("1" vs 1) önleyerek favori ürünleri süzer
  const favoriUrunler = useMemo(() => {
    const favSet = new Set(favoriIdler.map((id) => String(id)));
    return tumUrunler.filter((u) => u && favSet.has(String(u.id)));
  }, [tumUrunler, favoriIdler]);

  // Ürünü favorilerden çıkarır
  const handleFavoriCikar = (id) => {
    const hedef = String(id);
    const guncel = favoriIdler.filter((item) => String(item) !== hedef);
    setFavoriIdler(guncel);
    guvenliYaz(FAVORI_KEY, guncel);
    uyariGoster("💜 Favorilerden çıkarıldı.");
  };

  // Tüm favorileri temizler
  const handleTumunuTemizle = () => {
    setFavoriIdler([]);
    guvenliYaz(FAVORI_KEY, []);
    uyariGoster("🗑️ Tüm favoriler temizlendi.");
  };

  // Kart üzerinden sepete ürün ekler
  const handleSepeteEkle = (urun) => {
    if (!urun || urun.id === undefined) return;
    const idx = sepet.findIndex(
      (item) => String(item?.urun?.id) === String(urun.id)
    );
    let guncel;
    if (idx > -1) {
      guncel = [...sepet];
      guncel[idx] = {
        ...guncel[idx],
        adet: (Number(guncel[idx].adet) || 1) + 1,
      };
    } else {
      guncel = [...sepet, { urun, adet: 1 }];
    }
    setSepet(guncel);
    guvenliYaz(SEPET_KEY, guncel);
    uyariGoster(`🛒 "${urun.name || urun.ad || "Ürün"}" sepete eklendi!`);
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {/* Sağ altta açılan toast bildirim kutusu */}
      {bildirim && (
        <div className="fixed right-6 bottom-6 z-50 rounded-2xl bg-zinc-900 px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
          {bildirim}
        </div>
      )}

      {/* Üst başlık ve aksiyon butonları */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            ★ Favorilerim{" "}
            <span className="text-base font-normal text-zinc-500">
              ({favoriUrunler.length} ürün)
            </span>
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Beğendiğiniz tarif ve ürünleri buradan yönetebilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {favoriUrunler.length > 0 && (
            <button
              type="button"
              onClick={handleTumunuTemizle}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              🗑️ Temizle
            </button>
          )}
          <Link
            href="/urunler"
            className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            🍽️ Tariflere Dön
          </Link>
        </div>
      </div>

      {/* Yüklenme durumu, boş mesaj veya favori kart gridi */}
      {yukleniyor ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800"
            />
          ))}
        </div>
      ) : favoriUrunler.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-3xl">★</p>
          <h2 className="mt-3 text-lg font-bold">Henüz favori ürününüz yok</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Tarifler listesinden beğendiklerinizi favoriye ekleyebilirsiniz.
          </p>
          <Link
            href="/urunler"
            className="mt-5 inline-block rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            🍽️ Tarifleri Keşfet
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favoriUrunler.map((urun) => {
            const sepetItem = sepet.find(
              (item) => String(item?.urun?.id) === String(urun.id)
            );
            return (
              <UrunKarti
                key={urun.id}
                urun={urun}
                favoriMi={true}
                sepetAdedi={sepetItem ? Number(sepetItem.adet) || 0 : 0}
                onFavoriToggle={handleFavoriCikar}
                onSepeteEkle={handleSepeteEkle}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}