"use client"; // Porsiyon, makro oranları, malzeme işaretleme, favori/sepet ve bildirimler için Client Component

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link"; // Listeye geri dönmek için
import { createClient } from "@/lib/supabase/client"; // Supabase 'urunler' tablosu için
import { urunFiyatiGetir } from "./UrunKarti"; // Ortak fiyat fonksiyonu

// Ortak localStorage anahtarları ve senkronizasyon olayı
const FAVORI_KEY = "favori_urun_idler";
const SEPET_KEY = "sepet_urunleri";
const VERI_GUNCELLENDI_EVENT = "mutfak_yerel_veri_guncellendi";

// localStorage'dan güvenli dizi okur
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

// localStorage'a yazıp diğer bileşenlere haber verir
function guvenliYaz(key, deger) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(deger));
    window.dispatchEvent(new Event(VERI_GUNCELLENDI_EVENT));
  } catch (err) {
    console.error(err);
  }
}

// Dizi veya satır/virgül ayrılmış metni listeye çevirir
function listeyeCevir(deger) {
  if (Array.isArray(deger)) {
    return deger.map((x) => String(x).trim()).filter(Boolean);
  }
  if (typeof deger === "string") {
    return deger
      .split(/\r?\n|,/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

// Porsiyon kalorisine ve varsa veritabanı değerlerine göre protein/yağ/karbonhidrat (g ve %) hesaplar
function makrolariHesapla(urun, porsiyon, hesaplananKalori) {
  const carpan = porsiyon / 2;

  const hamProtein = Number(urun?.protein);
  const hamYag = Number(urun?.fat ?? urun?.yag);
  const hamKarb = Number(urun?.carbs ?? urun?.karbonhidrat);

  // Veritabanında makro sütunları doluysa porsiyonla çarp; değilse kaloriden dengeli tahmini hesapla
  const proteinG =
    Number.isFinite(hamProtein) && hamProtein > 0
      ? Math.round(hamProtein * carpan)
      : Math.round((hesaplananKalori * 0.25) / 4);

  const yagG =
    Number.isFinite(hamYag) && hamYag > 0
      ? Math.round(hamYag * carpan)
      : Math.round((hesaplananKalori * 0.3) / 9);

  const karbG =
    Number.isFinite(hamKarb) && hamKarb > 0
      ? Math.round(hamKarb * carpan)
      : Math.round((hesaplananKalori * 0.45) / 4);

  // Kalori karşılıkları (Protein: 4 kcal/g, Karb: 4 kcal/g, Yağ: 9 kcal/g)
  const proteinKcal = proteinG * 4;
  const karbKcal = karbG * 4;
  const yagKcal = yagG * 9;
  const toplamMakroKcal = Math.max(1, proteinKcal + karbKcal + yagKcal);

  return {
    proteinG,
    yagG,
    karbG,
    proteinOran: Math.round((proteinKcal / toplamMakroKcal) * 100),
    yagOran: Math.round((yagKcal / toplamMakroKcal) * 100),
    karbOran: Math.max(
      0,
      100 -
        Math.round((proteinKcal / toplamMakroKcal) * 100) -
        Math.round((yagKcal / toplamMakroKcal) * 100)
    ),
  };
}

export default function UrunDetayPaneli({ urunId }) {
  const [urun, setUrun] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [favoriIdler, setFavoriIdler] = useState([]);
  const [sepet, setSepet] = useState([]);
  const [bildirim, setBildirim] = useState("");
  const bildirimRef = useRef(null);

  // Porsiyon ve malzeme işaretleme state'leri
  const [porsiyon, setPorsiyon] = useState(2);
  const [seciliMalzemeler, setSeciliMalzemeler] = useState([]);

  // Sağ altta kısa süreli bildirim gösterir
  const uyariGoster = (mesaj) => {
    setBildirim(mesaj);
    if (bildirimRef.current) clearTimeout(bildirimRef.current);
    bildirimRef.current = setTimeout(() => setBildirim(""), 2200);
  };

  // Yerel verileri eşitler ve id'ye göre ürünü Supabase'den getirir
  useEffect(() => {
    const esitle = () => {
      setFavoriIdler(guvenliOku(FAVORI_KEY));
      setSepet(guvenliOku(SEPET_KEY));
    };

    esitle();
    window.addEventListener("storage", esitle);
    window.addEventListener(VERI_GUNCELLENDI_EVENT, esitle);

    const detayGetir = async () => {
      setYukleniyor(true);
      try {
        const supabase = createClient();
        const { data: tekKayit } = await supabase
          .from("urunler")
          .select("*")
          .eq("id", urunId)
          .maybeSingle();

        const kayit =
          tekKayit ||
          (
            await supabase.from("urunler").select("*")
          ).data?.find((item) => String(item?.id) === String(urunId)) ||
          null;

        setUrun(kayit);
        if (kayit) {
          const baslangicKisi = Number(kayit.servings ?? kayit.kisi ?? 2) || 2;
          setPorsiyon(baslangicKisi);
        }
      } catch (err) {
        console.error("Detay yüklenemedi:", err);
        setUrun(null);
      } finally {
        setYukleniyor(false);
      }
    };

    if (urunId !== undefined && urunId !== null) {
      detayGetir();
    }

    return () => {
      window.removeEventListener("storage", esitle);
      window.removeEventListener(VERI_GUNCELLENDI_EVENT, esitle);
      if (bildirimRef.current) clearTimeout(bildirimRef.current);
    };
  }, [urunId]);

  // Favoriye ekle / çıkar
  const handleFavoriToggle = () => {
    if (!urun || urun.id === undefined) return;
    const hedef = String(urun.id);
    const varMi = favoriIdler.some((item) => String(item) === hedef);
    const guncel = varMi
      ? favoriIdler.filter((item) => String(item) !== hedef)
      : [...favoriIdler, urun.id];

    setFavoriIdler(guncel);
    guvenliYaz(FAVORI_KEY, guncel);
    uyariGoster(varMi ? "💜 Favorilerden çıkarıldı." : "❤️ Favorilere eklendi!");
  };

  // Sepete ekle
  const handleSepeteEkle = () => {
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
    uyariGoster(`🛒 "${urun.name || urun.ad || "Tarif"}" sepete eklendi!`);
  };

  // Malzeme satırını işaretler
  const malzemeTikla = (index) => {
    setSeciliMalzemeler((onceki) =>
      onceki.includes(index)
        ? onceki.filter((item) => item !== index)
        : [...onceki, index]
    );
  };

  if (yukleniyor) {
    return (
      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
      </section>
    );
  }

  if (!urun) {
    return (
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-3xl">🍽️</p>
          <h1 className="mt-3 text-xl font-bold">Tarif veya ürün bulunamadı</h1>
          <Link
            href="/urunler"
            className="mt-5 inline-block rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            ← Tarifler Listesine Dön
          </Link>
        </div>
      </section>
    );
  }

  const ad = urun.name || urun.ad || "Tarif";
  const gorsel = urun.image || urun.gorsel_url || "";
  const fiyat = urunFiyatiGetir(urun);
  const favoriMi = favoriIdler.some((item) => String(item) === String(urun.id));
  const sepetKaydi = sepet.find(
    (item) => String(item?.urun?.id) === String(urun.id)
  );
  const sepettekiAdet = sepetKaydi ? Number(sepetKaydi.adet) || 0 : 0;

  const hazirlikDk = Number(urun.prepTimeMinutes ?? urun.hazirlik ?? 15) || 15;
  const pisirmeDk = Number(urun.cookTimeMinutes ?? urun.pisirme ?? 20) || 20;
  const toplamSure = hazirlikDk + pisirmeDk;
  const bazKalori = Number(urun.caloriesPerServing ?? urun.kalori ?? 280) || 280;
  const hesaplananKalori = Math.round(bazKalori * (porsiyon / 2));
  const makrolar = makrolariHesapla(urun, porsiyon, hesaplananKalori);

  const malzemeler = listeyeCevir(urun.ingredients ?? urun.malzemeler);
  const adimlar = listeyeCevir(urun.instructions ?? urun.hazirlanis);

  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {/* Sağ alt toast bildirimi */}
      {bildirim && (
        <div className="fixed right-6 bottom-6 z-50 rounded-2xl bg-zinc-900 px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
          {bildirim}
        </div>
      )}

      {/* Üst gezinme */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/urunler"
          className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          ← Tüm Tarifler
        </Link>
        <span className="text-xs text-zinc-500">
          {urun.cuisine || urun.mutfak || "Genel"} •{" "}
          {urun.difficulty || urun.zorluk || "Orta"}
        </span>
      </div>

      {/* ÜST ALAN: Sol tarafta yemek resmi, sağ tarafta bilgiler + porsiyon + makro oranları + butonlar */}
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm lg:grid-cols-2 lg:p-8 dark:border-zinc-800 dark:bg-zinc-900">
        {/* Sol: Yemek görseli */}
        <div className="aspect-square w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
          {gorsel ? (
            <Image
              src={gorsel}
              alt={ad}
              width={800}
              height={800}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-zinc-400">
              🖼️ Görsel bulunamadı
            </div>
          )}
        </div>

        {/* Sağ: Başlık, 4 kutu, porsiyon ayarı, makro oranları ve aksiyon butonları */}
        <div className="flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">{ad}</h1>
                <p className="mt-1.5 text-xs text-zinc-500">
                  ⏰ Toplam {toplamSure} dk • ⭐ {urun.rating ?? urun.puan ?? "4.8"} puan
                </p>
              </div>
              <span className="shrink-0 rounded-xl bg-emerald-50 px-4 py-2 text-xl font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {fiyat} ₺
              </span>
            </div>

            {/* Hazırlık / Pişirme / Kalori / Porsiyon */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-800/60">
                <p className="text-[11px] text-zinc-500">⏱️ Hazırlık</p>
                <p className="mt-1 text-sm font-bold">{hazirlikDk} dk</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-800/60">
                <p className="text-[11px] text-zinc-500">🍳 Pişirme</p>
                <p className="mt-1 text-sm font-bold">{pisirmeDk} dk</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-800/60">
                <p className="text-[11px] text-zinc-500">🔥 Kalori</p>
                <p className="mt-1 text-sm font-bold">{hesaplananKalori} kcal</p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-800/60">
                <p className="text-[11px] text-zinc-500">👤 Porsiyon</p>
                <p className="mt-1 text-sm font-bold">{porsiyon} kişi</p>
              </div>
            </div>

            {/* Porsiyon ayarlayıcı */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
              <div>
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  🍽️ Porsiyon Ayarla
                </p>
                <p className="text-[11px] text-zinc-500">
                  Kalori ve makro değerleri seçili porsiyona göre güncellenir.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPorsiyon((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-sm font-bold hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  -
                </button>
                <span className="min-w-14 text-center text-xs font-bold">
                  {porsiyon} kişi
                </span>
                <button
                  type="button"
                  onClick={() => setPorsiyon((p) => Math.min(12, p + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white text-sm font-bold hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  +
                </button>
              </div>
            </div>

            {/* Resmin yanındaki boşluğu dolduran Protein / Yağ / Karbonhidrat oran kutusu */}
            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/30">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  ⚖️ Makro Oranları ({porsiyon} kişilik)
                </span>
                <span className="text-[11px] text-zinc-500">
                  P %{makrolar.proteinOran} • K %{makrolar.karbOran} • Y %{makrolar.yagOran}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-sky-200/80 bg-sky-50/80 p-2.5 dark:border-sky-900/50 dark:bg-sky-950/30">
                  <p className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    🥩 Protein
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-sky-900 dark:text-sky-100">
                    {makrolar.proteinG}g
                  </p>
                  <p className="text-[10px] text-sky-600 dark:text-sky-400">
                    %{makrolar.proteinOran}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    🌾 Karbonhidrat
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-amber-900 dark:text-amber-100">
                    {makrolar.karbG}g
                  </p>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400">
                    %{makrolar.karbOran}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-200/80 bg-rose-50/80 p-2.5 dark:border-rose-900/50 dark:bg-rose-950/30">
                  <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    🫒 Yağ
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-rose-900 dark:text-rose-100">
                    {makrolar.yagG}g
                  </p>
                  <p className="text-[10px] text-rose-600 dark:text-rose-400">
                    %{makrolar.yagOran}
                  </p>
                </div>
              </div>

              {/* İnce makro dağılım çubuğu */}
              <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                <div
                  style={{ width: `${makrolar.proteinOran}%` }}
                  className="bg-sky-500 transition-all"
                />
                <div
                  style={{ width: `${makrolar.karbOran}%` }}
                  className="bg-amber-400 transition-all"
                />
                <div
                  style={{ width: `${makrolar.yagOran}%` }}
                  className="bg-rose-500 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Sepete Ekle & Favoriye Ekle */}
          <div className="flex flex-wrap gap-3 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleSepeteEkle}
              className="flex-1 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
            >
              🛒 Sepete Ekle {sepettekiAdet > 0 ? `(${sepettekiAdet})` : ""}
            </button>

            <button
              type="button"
              onClick={handleFavoriToggle}
              className={`rounded-xl border px-5 py-3 text-sm font-semibold transition ${
                favoriMi
                  ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              }`}
            >
              {favoriMi ? "❤️ Favoride" : "💜 Favoriye Ekle"}
            </button>
          </div>
        </div>
      </div>

      {/* ALT ALAN: Malzemeler ve Hazırlanışı */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">🧂 Malzemeler</h2>
          {malzemeler.length > 0 ? (
            <ul className="mt-4 space-y-2.5 text-sm">
              {malzemeler.map((malzeme, i) => {
                const isaretli = seciliMalzemeler.includes(i);
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => malzemeTikla(i)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left transition ${
                        isaretli
                          ? "border-emerald-200 bg-emerald-50/60 text-zinc-400 line-through dark:border-emerald-900/50 dark:bg-emerald-950/20"
                          : "border-zinc-100 bg-zinc-50/60 text-zinc-700 hover:bg-zinc-100/70 dark:border-zinc-800 dark:bg-zinc-800/40 dark:text-zinc-200"
                      }`}
                    >
                      <span>{isaretli ? "✅" : "⬜"}</span>
                      <span>{malzeme}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl bg-zinc-50 p-4 text-xs text-zinc-500 dark:bg-zinc-800/50">
              Bu tarif için malzeme listesi henüz eklenmemiş.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-bold">👩‍🍳 Hazırlanışı</h2>
          {adimlar.length > 0 ? (
            <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
              {adimlar.map((adim, i) => (
                <li key={i}>{adim}</li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 rounded-xl bg-zinc-50 p-4 text-xs text-zinc-500 dark:bg-zinc-800/50">
              Hazırlanış adımları yakında eklenecek.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}