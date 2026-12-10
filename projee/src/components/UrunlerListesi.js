"use client"; // Filtreleme, favori/sepet güncellemeleri ve toast bildirimi için Client Component

import { useEffect, useMemo, useRef, useState } from "react";
import UrunKarti, { urunFiyatiGetir } from "./UrunKarti";

// Ortak localStorage anahtarları ve diğer bileşenlerle senkronizasyon olayı
const FAVORI_KEY = "favori_urun_idler";
const SEPET_KEY = "sepet_urunleri";
const VERI_GUNCELLENDI_EVENT = "mutfak_yerel_veri_guncellendi";

// localStorage'dan güvenli dizi okuma yardımcısı
function diziyiGuvenliOku(key) {
  if (typeof window === "undefined") return [];
  try {
    const ham = window.localStorage.getItem(key);
    if (!ham) return [];
    const parsed = JSON.parse(ham);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// localStorage'a yazıp Navbar ve diğer bileşenlere haber veren yardımcı (sadece kullanıcı işleminde çağrılır)
function diziyiGuvenliYaz(key, deger) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(deger));
    window.dispatchEvent(new Event(VERI_GUNCELLENDI_EVENT));
  } catch (err) {
    console.error(`${key} kaydedilemedi:`, err);
  }
}

export default function UrunlerListesi({
  ilkUrunler = [],
  initialArama = "",
  initialMutfak = "",
}) {
  const guvenliUrunler = useMemo(
    () => (Array.isArray(ilkUrunler) ? ilkUrunler.filter(Boolean) : []),
    [ilkUrunler],
  );

  // Filtre ve sıralama state'leri
  const [arama, setArama] = useState(String(initialArama || ""));
  const [zorluk, setZorluk] = useState("");
  const [mutfak, setMutfak] = useState(String(initialMutfak || ""));
  const [ogun, setOgun] = useState("");
  const [kisi, setKisi] = useState("");
  const [maxHazirlik, setMaxHazirlik] = useState("");
  const [maxPisirme, setMaxPisirme] = useState("");
  const [maxKalori, setMaxKalori] = useState("");
  const [maxFiyat, setMaxFiyat] = useState("");
  const [siralama, setSiralama] = useState("");

  // Favori ve sepet state'leri
  const [favoriIdler, setFavoriIdler] = useState([]);
  const [sepet, setSepet] = useState([]);

  // Sağ altta açılan toast bildirimi
  const [bildirim, setBildirim] = useState("");
  const bildirimZamanlayici = useRef(null);

  const bildirimGoster = (mesaj) => {
    setBildirim(mesaj);
    if (bildirimZamanlayici.current) clearTimeout(bildirimZamanlayici.current);
    bildirimZamanlayici.current = setTimeout(() => setBildirim(""), 2200);
  };

  // İlk açılışta ve harici değişikliklerde veriyi okur (sonsuz döngüye girmez)
  useEffect(() => {
    const senkronizeEt = () => {
      setFavoriIdler(diziyiGuvenliOku(FAVORI_KEY));
      setSepet(diziyiGuvenliOku(SEPET_KEY));
    };

    senkronizeEt();
    window.addEventListener("storage", senkronizeEt);
    window.addEventListener(VERI_GUNCELLENDI_EVENT, senkronizeEt);

    return () => {
      window.removeEventListener("storage", senkronizeEt);
      window.removeEventListener(VERI_GUNCELLENDI_EVENT, senkronizeEt);
      if (bildirimZamanlayici.current) clearTimeout(bildirimZamanlayici.current);
    };
  }, []);

  // Favori ekleme / çıkarma
  const handleFavoriToggle = (id) => {
    const hedefId = String(id);
    const varMi = favoriIdler.some((item) => String(item) === hedefId);
    const guncel = varMi
      ? favoriIdler.filter((item) => String(item) !== hedefId)
      : [...favoriIdler, id];

    setFavoriIdler(guncel);
    diziyiGuvenliYaz(FAVORI_KEY, guncel);
    bildirimGoster(varMi ? "♡ Favorilerden çıkarıldı." : "❤️ Favorilere eklendi!");
  };

  // Sepete ekleme
  const handleSepeteEkle = (urun) => {
    if (!urun || urun.id === undefined) return;
    const mevcutIndex = sepet.findIndex(
      (item) => String(item?.urun?.id) === String(urun.id)
    );

    let guncel;
    if (mevcutIndex > -1) {
      guncel = [...sepet];
      guncel[mevcutIndex] = {
        ...guncel[mevcutIndex],
        adet: (Number(guncel[mevcutIndex].adet) || 1) + 1,
      };
    } else {
      guncel = [...sepet, { urun, adet: 1 }];
    }

    setSepet(guncel);
    diziyiGuvenliYaz(SEPET_KEY, guncel);
    bildirimGoster(`🛒 "${urun.name || urun.ad || "Ürün"}" sepete eklendi!`);
  };

  // Filtre seçenekleri
  const secenekler = useMemo(() => {
    const uniq = (arr) => [
      ...new Set(
        arr
          .map((x) => (x === null || x === undefined ? "" : String(x).trim()))
          .filter(Boolean)
      ),
    ];

    return {
      zorluklar: uniq(guvenliUrunler.map((u) => u.difficulty ?? u.zorluk)),
      mutfaklar: uniq(guvenliUrunler.map((u) => u.cuisine ?? u.mutfak)),
      ogunler: uniq(
        guvenliUrunler.flatMap((u) =>
          Array.isArray(u.mealType) ? u.mealType : [u.mealType ?? u.ogun]
        )
      ),
      kisiler: uniq(guvenliUrunler.map((u) => u.servings ?? u.kisi)).sort(
        (a, b) => Number(a) - Number(b)
      ),
    };
  }, [guvenliUrunler]);

  const filtreleriTemizle = () => {
    setArama("");
    setZorluk("");
    setMutfak("");
    setOgun("");
    setKisi("");
    setMaxHazirlik("");
    setMaxPisirme("");
    setMaxKalori("");
    setMaxFiyat("");
    setSiralama("");
  };

  const aktifFiltreler = [
    arama && { key: "arama", label: `🔍 "${arama}"`, clear: () => setArama("") },
    zorluk && { key: "zorluk", label: `🎯 ${zorluk}`, clear: () => setZorluk("") },
    mutfak && { key: "mutfak", label: `🌍 ${mutfak}`, clear: () => setMutfak("") },
    ogun && { key: "ogun", label: `🍽️ ${ogun}`, clear: () => setOgun("") },
    kisi && { key: "kisi", label: `👤 ${kisi} kişi`, clear: () => setKisi("") },
    maxHazirlik && {
      key: "hazirlik",
      label: `⏱️ ≤ ${maxHazirlik} dk`,
      clear: () => setMaxHazirlik(""),
    },
    maxPisirme && {
      key: "pisirme",
      label: `🍳 ≤ ${maxPisirme} dk`,
      clear: () => setMaxPisirme(""),
    },
    maxKalori && {
      key: "kalori",
      label: `🔥 ≤ ${maxKalori} kcal`,
      clear: () => setMaxKalori(""),
    },
    maxFiyat && {
      key: "fiyat",
      label: `💰 ≤ ${maxFiyat} ₺`,
      clear: () => setMaxFiyat(""),
    },
  ].filter(Boolean);

  const filtrelenmisUrunler = useMemo(() => {
    const liste = guvenliUrunler.filter((u) => {
      const ad = String(u.name ?? u.ad ?? "").toLowerCase();
      if (arama.trim() && !ad.includes(arama.trim().toLowerCase())) return false;
      if (zorluk && String(u.difficulty ?? u.zorluk ?? "") !== zorluk) return false;
      if (mutfak && String(u.cuisine ?? u.mutfak ?? "") !== mutfak) return false;

      const uOgunler = (
        Array.isArray(u.mealType) ? u.mealType : [u.mealType ?? u.ogun]
      )
        .filter((x) => x !== null && x !== undefined)
        .map((x) => String(x));
      if (ogun && !uOgunler.includes(ogun)) return false;

      if (kisi && Number(u.servings ?? u.kisi ?? 0) !== Number(kisi)) return false;
      if (
        maxHazirlik &&
        Number(u.prepTimeMinutes ?? u.hazirlik ?? 0) > Number(maxHazirlik)
      )
        return false;
      if (
        maxPisirme &&
        Number(u.cookTimeMinutes ?? u.pisirme ?? 0) > Number(maxPisirme)
      )
        return false;
      if (
        maxKalori &&
        Number(u.caloriesPerServing ?? u.kalori ?? 0) > Number(maxKalori)
      )
        return false;
      if (maxFiyat && urunFiyatiGetir(u) > Number(maxFiyat)) return false;

      return true;
    });

    const kopya = [...liste];
    switch (siralama) {
      case "az":
        kopya.sort((a, b) =>
          String(a.name ?? a.ad ?? "").localeCompare(String(b.name ?? b.ad ?? ""), "tr")
        );
        break;
      case "za":
        kopya.sort((a, b) =>
          String(b.name ?? b.ad ?? "").localeCompare(String(a.name ?? a.ad ?? ""), "tr")
        );
        break;
      case "fiyat-asc":
        kopya.sort((a, b) => urunFiyatiGetir(a) - urunFiyatiGetir(b));
        break;
      case "fiyat-desc":
        kopya.sort((a, b) => urunFiyatiGetir(b) - urunFiyatiGetir(a));
        break;
      case "puan-desc":
        kopya.sort(
          (a, b) => (Number(b.rating ?? b.puan ?? 0) || 0) - (Number(a.rating ?? a.puan ?? 0) || 0)
        );
        break;
      case "puan-asc":
        kopya.sort(
          (a, b) => (Number(a.rating ?? a.puan ?? 0) || 0) - (Number(b.rating ?? b.puan ?? 0) || 0)
        );
        break;
      case "hazirlik-asc":
        kopya.sort(
          (a, b) =>
            (Number(a.prepTimeMinutes ?? a.hazirlik ?? 0) || 0) -
            (Number(b.prepTimeMinutes ?? b.hazirlik ?? 0) || 0)
        );
        break;
      case "pisirme-asc":
        kopya.sort(
          (a, b) =>
            (Number(a.cookTimeMinutes ?? a.pisirme ?? 0) || 0) -
            (Number(b.cookTimeMinutes ?? b.pisirme ?? 0) || 0)
        );
        break;
      case "kalori-asc":
        kopya.sort(
          (a, b) =>
            (Number(a.caloriesPerServing ?? a.kalori ?? 0) || 0) -
            (Number(b.caloriesPerServing ?? b.kalori ?? 0) || 0)
        );
        break;
      case "kalori-desc":
        kopya.sort(
          (a, b) =>
            (Number(b.caloriesPerServing ?? b.kalori ?? 0) || 0) -
            (Number(a.caloriesPerServing ?? a.kalori ?? 0) || 0)
        );
        break;
      default:
        break;
    }

    return kopya;
  }, [
    guvenliUrunler,
    arama,
    zorluk,
    mutfak,
    ogun,
    kisi,
    maxHazirlik,
    maxPisirme,
    maxKalori,
    maxFiyat,
    siralama,
  ]);

  const favSet = useMemo(
    () => new Set(favoriIdler.map((id) => String(id))),
    [favoriIdler]
  );

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10 lg:flex-row">
      {bildirim && (
        <div className="fixed right-6 bottom-6 z-50 rounded-2xl bg-zinc-900 px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
          {bildirim}
        </div>
      )}

      {/* Sol filtre paneli */}
      <aside className="h-fit w-full shrink-0 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm lg:sticky lg:top-20 lg:w-80 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-5 flex items-center justify-between border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold">⚙️ Filtreler</h2>
            {aktifFiltreler.length > 0 && (
              <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                {aktifFiltreler.length}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={filtreleriTemizle}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Sıfırla
          </button>
        </div>

        <div className="space-y-5 text-sm">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              🔍 Tarif veya Ürün Ara
            </label>
            <input
              type="text"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Örn: Pizza, Cookie..."
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              ⚡ Hızlı Filtreler
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMaxHazirlik((prev) => (prev === "15" ? "" : "15"))}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  maxHazirlik === "15"
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                ⏱️ ≤ 15 dk
              </button>
              <button
                type="button"
                onClick={() => setMaxKalori((prev) => (prev === "250" ? "" : "250"))}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  maxKalori === "250"
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                🔥 ≤ 250 kcal
              </button>
              <button
                type="button"
                onClick={() => setMaxFiyat((prev) => (prev === "100" ? "" : "100"))}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  maxFiyat === "100"
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                💰 ≤ 100 ₺
              </button>
            </div>
          </div>

          <div className="space-y-3.5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                🎯 Zorluk Seviyesi
              </label>
              <select
                value={zorluk}
                onChange={(e) => setZorluk(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                <option value="">Tüm Zorluklar</option>
                {secenekler.zorluklar.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                🌍 Mutfak
              </label>
              <select
                value={mutfak}
                onChange={(e) => setMutfak(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                <option value="">Tüm Mutfaklar</option>
                {secenekler.mutfaklar.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  🍽️ Öğün
                </label>
                <select
                  value={ogun}
                  onChange={(e) => setOgun(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-2.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                >
                  <option value="">Tümü</option>
                  {secenekler.ogunler.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  👤 Kişi Sayısı
                </label>
                <select
                  value={kisi}
                  onChange={(e) => setKisi(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-2.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                >
                  <option value="">Tümü</option>
                  {secenekler.kisiler.map((item) => (
                    <option key={item} value={item}>
                      {item} kişi
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                ⏱️ Hazırlık (≤ dk)
              </label>
              <input
                type="number"
                min="0"
                value={maxHazirlik}
                onChange={(e) => setMaxHazirlik(e.target.value)}
                placeholder="Örn: 20"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                🍳 Pişirme (≤ dk)
              </label>
              <input
                type="number"
                min="0"
                value={maxPisirme}
                onChange={(e) => setMaxPisirme(e.target.value)}
                placeholder="Örn: 15"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                🔥 Kalori (≤)
              </label>
              <input
                type="number"
                min="0"
                value={maxKalori}
                onChange={(e) => setMaxKalori(e.target.value)}
                placeholder="Örn: 300"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                💰 Fiyat (≤ ₺)
              </label>
              <input
                type="number"
                min="0"
                value={maxFiyat}
                onChange={(e) => setMaxFiyat(e.target.value)}
                placeholder="Örn: 150"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={filtreleriTemizle}
            className="w-full rounded-xl border border-zinc-300 bg-zinc-50 py-2.5 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
          >
            Filtreleri Temizle
          </button>
        </div>
      </aside>

      {/* Sağ ürün listesi */}
      <div className="flex-1">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">
            Ürünler{" "}
            <span className="text-sm font-normal text-zinc-500">
              ({filtrelenmisUrunler.length} sonuç)
            </span>
          </h1>

          <select
            value={siralama}
            onChange={(e) => setSiralama(e.target.value)}
            className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <option value="">Sıralama</option>
            <option value="az">İsim: A - Z</option>
            <option value="za">İsim: Z - A</option>
            <option value="fiyat-asc">Fiyat: Düşük → Yüksek</option>
            <option value="fiyat-desc">Fiyat: Yüksek → Düşük</option>
            <option value="puan-desc">Puan: Yüksek → Düşük</option>
            <option value="puan-asc">Puan: Düşük → Yüksek</option>
            <option value="hazirlik-asc">Hazırlanma Süresi: Kısa → Uzun</option>
            <option value="pisirme-asc">Pişirme Süresi: Kısa → Uzun</option>
            <option value="kalori-asc">Kalori: Düşük → Yüksek</option>
            <option value="kalori-desc">Kalori: Yüksek → Düşük</option>
          </select>
        </div>

        {aktifFiltreler.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {aktifFiltreler.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={f.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <span>{f.label}</span>
                <span className="text-zinc-400">×</span>
              </button>
            ))}
          </div>
        )}

        {filtrelenmisUrunler.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Seçili kriterlere uygun ürün bulunamadı.
            </p>
            <button
              type="button"
              onClick={filtreleriTemizle}
              className="mt-3 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Filtreleri Sıfırla
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtrelenmisUrunler.map((urun, idx) => {
              const sepetItem = sepet.find(
                (item) => String(item?.urun?.id) === String(urun.id)
              );
              return (
                <UrunKarti
                  key={urun.id ?? idx}
                  urun={urun}
                  favoriMi={favSet.has(String(urun.id))}
                  sepetAdedi={sepetItem ? Number(sepetItem.adet) || 0 : 0}
                  onFavoriToggle={handleFavoriToggle}
                  onSepeteEkle={handleSepeteEkle}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}