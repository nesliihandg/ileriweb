"use client"; // Sepet adet/silme işlemleri, sipariş özeti kaydı ve localStorage senkronizasyonu için Client Component

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link"; // Ürünlere geri dönmek için
import { urunFiyatiGetir } from "./UrunKarti"; // Ortak fiyat hesaplama fonksiyonu

// Ortak localStorage anahtarları ve diğer bileşenlerle senkronizasyon olayı
const SEPET_KEY = "sepet_urunleri";
const SIPARIS_OZET_KEY = "mutfak_siparis_ozetleri";
const VERI_GUNCELLENDI_EVENT = "mutfak_yerel_veri_guncellendi";

// localStorage'dan sepet dizisini güvenli şekilde okur
function sepetiOku() {
  if (typeof window === "undefined") return [];
  try {
    const ham = window.localStorage.getItem(SEPET_KEY);
    const parsed = ham ? JSON.parse(ham) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Sepeti localStorage'a kaydedip Navbar ve diğer bileşenleri günceller
function sepetiYaz(deger) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SEPET_KEY, JSON.stringify(deger));
    window.dispatchEvent(new Event(VERI_GUNCELLENDI_EVENT));
  } catch (err) {
    console.error(err);
  }
}

// Oluşturulan sipariş özetini Hesabım sayfasında görünmesi için kaydeder
function siparisOzetiKaydet(ozet) {
  if (typeof window === "undefined") return;
  try {
    const ham = window.localStorage.getItem(SIPARIS_OZET_KEY);
    const mevcut = ham ? JSON.parse(ham) : [];
    const liste = Array.isArray(mevcut) ? mevcut : [];
    const guncel = [ozet, ...liste].slice(0, 15);
    window.localStorage.setItem(SIPARIS_OZET_KEY, JSON.stringify(guncel));
    window.dispatchEvent(new Event(VERI_GUNCELLENDI_EVENT));
  } catch (err) {
    console.error(err);
  }
}

export default function SepetPaneli() {
  const [sepet, setSepet] = useState([]);
  const [siparisTamam, setSiparisTamam] = useState(false);
  const [bildirim, setBildirim] = useState("");
  const bildirimRef = useRef(null);

  // Sağ altta kısa süreli bildirim gösterir
  const uyariGoster = (mesaj) => {
    setBildirim(mesaj);
    if (bildirimRef.current) clearTimeout(bildirimRef.current);
    bildirimRef.current = setTimeout(() => setBildirim(""), 2200);
  };

  // İlk açılışta ve başka sayfalardan yapılan değişikliklerde sepeti eşitler
  useEffect(() => {
    const esitle = () => setSepet(sepetiOku());
    esitle();

    window.addEventListener("storage", esitle);
    window.addEventListener(VERI_GUNCELLENDI_EVENT, esitle);

    return () => {
      window.removeEventListener("storage", esitle);
      window.removeEventListener(VERI_GUNCELLENDI_EVENT, esitle);
      if (bildirimRef.current) clearTimeout(bildirimRef.current);
    };
  }, []);

  // Ürünün sepetteki adedini artırır/azaltır; 0 olursa listeden çıkarır
  const adetDegistir = (id, fark) => {
    setSiparisTamam(false);
    const guncel = sepet
      .map((item) =>
        String(item?.urun?.id) === String(id)
          ? { ...item, adet: (Number(item?.adet) || 0) + fark }
          : item
      )
      .filter((item) => item?.urun && (Number(item?.adet) || 0) > 0);

    setSepet(guncel);
    sepetiYaz(guncel);
    uyariGoster(fark > 0 ? "➕ Adet artırıldı." : "➖ Adet güncellendi.");
  };

  // Tek bir ürünü sepetten siler
  const urunuSil = (id) => {
    setSiparisTamam(false);
    const guncel = sepet.filter(
      (item) => String(item?.urun?.id) !== String(id)
    );
    setSepet(guncel);
    sepetiYaz(guncel);
    uyariGoster("🗑️ Ürün sepetten çıkarıldı.");
  };

  // Sepeti tamamen boşaltır
  const sepetiBosalt = () => {
    setSepet([]);
    setSiparisTamam(false);
    sepetiYaz([]);
    uyariGoster("🛒 Sepet boşaltıldı.");
  };

  // Toplam ürün adedi ve genel sepet tutarı
  const toplamAdet = useMemo(
    () => sepet.reduce((t, i) => t + (Number(i?.adet) || 0), 0),
    [sepet]
  );

  const genelToplam = useMemo(
    () =>
      sepet.reduce(
        (t, i) => t + urunFiyatiGetir(i?.urun) * (Number(i?.adet) || 0),
        0
      ),
    [sepet]
  );

  // Sipariş özetini oluşturup Hesabım ekranına kaydeder
  const handleSiparisTamamla = () => {
    if (sepet.length === 0) return;

    const kalemler = sepet.map(({ urun, adet }) => ({
      id: urun?.id,
      ad: urun?.name || urun?.ad || "Ürün",
      adet: Number(adet) || 1,
      fiyat: urunFiyatiGetir(urun),
    }));

    siparisOzetiKaydet({
      id: `SIP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      tarih: new Date().toLocaleString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      toplamAdet,
      genelToplam,
      kalemler,
    });

    setSiparisTamam(true);
    uyariGoster("🧾 Sipariş özeti Hesabım sayfasına eklendi!");
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {/* Sağ altta çıkan bildirim kutusu */}
      {bildirim && (
        <div className="fixed right-6 bottom-6 z-50 rounded-2xl bg-zinc-900 px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
          {bildirim}
        </div>
      )}

      {/* Başlık ve geri dönüş linki */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">🛒 Sepetim</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Sepetteki ürünleri düzenleyebilir ve toplam tutarı görebilirsiniz.
          </p>
        </div>

        <Link
          href="/urunler"
          className="rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          ← Tariflere Dön
        </Link>
      </div>

      {/* Sipariş özeti onay mesajı */}
      {siparisTamam && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          ✅ Sipariş özetiniz hazırlandı ve Hesabım bölümüne kaydedildi!
        </div>
      )}

      {sepet.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-3xl">🛒</p>
          <p className="mt-3 text-base font-semibold">Sepetiniz şu an boş.</p>
          <Link
            href="/urunler"
            className="mt-5 inline-block rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Tariflere Göz At
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Sol 2 kolon: Sepet ürün satırları */}
          <div className="space-y-3.5 lg:col-span-2">
            {sepet.map(({ urun, adet }) => {
              const gorsel = urun?.image || urun?.gorsel_url || "";
              const ad = urun?.name || urun?.ad || "Ürün";
              const fiyat = urunFiyatiGetir(urun);
              const say = Number(adet) || 1;

              return (
                <div
                  key={urun.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                      {gorsel ? (
                        <Image
                          src={gorsel}
                          alt={ad}
                          fill
                          sizes="64px"
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-zinc-400">
                          🖼️ Yok
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/urunler/${urun.id}`}
                        className="block truncate text-sm font-semibold hover:underline"
                      >
                        {ad}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        💰 Birim: {fiyat} ₺
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="flex items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs dark:border-zinc-700">
                      <button
                        type="button"
                        onClick={() => adetDegistir(urun.id, -1)}
                        className="font-bold hover:text-rose-600"
                      >
                        -
                      </button>
                      <span className="font-semibold">{say}</span>
                      <button
                        type="button"
                        onClick={() => adetDegistir(urun.id, 1)}
                        className="font-bold hover:text-emerald-600"
                      >
                        +
                      </button>
                    </div>

                    <span className="min-w-16 text-right text-sm font-bold">
                      {fiyat * say} ₺
                    </span>

                    <button
                      type="button"
                      onClick={() => urunuSil(urun.id)}
                      className="rounded-lg p-1.5 text-xs text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={sepetiBosalt}
              className="text-xs font-medium text-rose-600 hover:underline"
            >
              🗑️ Sepeti Boşalt
            </button>
          </div>

          {/* Sağ kolon: Sipariş özeti kartı */}
          <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="text-base font-bold">🧾 Sipariş Özeti</h2>

            <div className="mt-4 space-y-2.5 border-b border-zinc-100 pb-4 text-xs dark:border-zinc-800">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>📦 Toplam Adet</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {toplamAdet} adet
                </span>
              </div>
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>💰 Genel Toplam</span>
                <span className="text-sm font-bold text-emerald-600">
                  {genelToplam} ₺
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSiparisTamamla}
              className="mt-5 w-full rounded-xl bg-zinc-900 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
            >
              ✅ Siparişi Tamamla
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}