"use client"; // Supabase auth işlemleri, misafir modu, sipariş özetleri ve sağ alt bildirim için Client Component

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation"; // Çıkış sonrası yönlendirme için
import { createClient } from "@/lib/supabase/client"; // Supabase oturum ve kimlik doğrulama için

// Ortak localStorage anahtarları ve senkronizasyon olayı
const MISAFIR_KEY = "hesabim_misafir_modu";
const SIPARIS_OZET_KEY = "mutfak_siparis_ozetleri";
const VERI_GUNCELLENDI_EVENT = "mutfak_yerel_veri_guncellendi";

// Sipariş özetlerini güvenli şekilde okur
function siparisOzetleriniOku() {
  if (typeof window === "undefined") return [];
  try {
    const ham = window.localStorage.getItem(SIPARIS_OZET_KEY);
    const parsed = ham ? JSON.parse(ham) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function HesabimPaneli() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [yukleniyor, setYukleniyor] = useState(true);
  const [kullanici, setKullanici] = useState(null);
  const [misafirMi, setMisafirMi] = useState(false);
  const [siparisOzetleri, setSiparisOzetleri] = useState([]);

  // Giriş / kayıt formu state'leri
  const [kip, setKip] = useState("giris"); // "giris" | "kayit"
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [mesaj, setMesaj] = useState("");
  const [hata, setHata] = useState("");
  const [islemSuruyor, setIslemSuruyor] = useState(false);

  // Sağ altta çıkan toast bildirimi
  const [bildirim, setBildirim] = useState("");
  const bildirimRef = useRef(null);

  const bildirimGoster = (metin) => {
    setBildirim(metin);
    if (bildirimRef.current) clearTimeout(bildirimRef.current);
    bildirimRef.current = setTimeout(() => setBildirim(""), 2600);
  };

  useEffect(() => {
    let aktif = true;

    const ozetleriEsitle = () => {
      if (!aktif) return;
      setSiparisOzetleri(siparisOzetleriniOku());
    };

    ozetleriEsitle();
    window.addEventListener("storage", ozetleriEsitle);
    window.addEventListener(VERI_GUNCELLENDI_EVENT, ozetleriEsitle);

    const oturumuKontrolEt = async () => {
      try {
        const misafirKayit =
          typeof window !== "undefined" &&
          window.localStorage.getItem(MISAFIR_KEY) === "1";

        const { data } = await supabase.auth.getUser();
        if (!aktif) return;

        const mevcutKullanici = data?.user ?? null;
        setKullanici(mevcutKullanici);

        if (mevcutKullanici) {
          setMisafirMi(false);
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(MISAFIR_KEY);
          }
        } else {
          setMisafirMi(misafirKayit);
        }
      } catch (err) {
        console.error("Oturum kontrol hatası:", err);
      } finally {
        if (aktif) setYukleniyor(false);
      }
    };

    oturumuKontrolEt();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!aktif) return;
        const yeniKullanici = session?.user ?? null;
        setKullanici(yeniKullanici);
        if (yeniKullanici) {
          setMisafirMi(false);
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(MISAFIR_KEY);
          }
        }
        setYukleniyor(false);
      }
    );

    return () => {
      aktif = false;
      listener?.subscription?.unsubscribe();
      window.removeEventListener("storage", ozetleriEsitle);
      window.removeEventListener(VERI_GUNCELLENDI_EVENT, ozetleriEsitle);
      if (bildirimRef.current) clearTimeout(bildirimRef.current);
    };
  }, [supabase]);

  // E-posta ve şifre ile giriş veya kayıt
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setHata("");
    setMesaj("");

    if (!email.trim() || !sifre.trim()) {
      setHata("Lütfen e-posta ve şifre alanlarını doldurun.");
      return;
    }

    setIslemSuruyor(true);
    try {
      if (kip === "giris") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: sifre,
        });
        if (error) throw error;

        setKullanici(data?.user ?? null);
        setMisafirMi(false);
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(MISAFIR_KEY);
        }
        bildirimGoster("✅ Hesabınıza giriş yapıldı!");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: sifre,
        });
        if (error) throw error;

        if (data?.user) {
          setKullanici(data.user);
          bildirimGoster("🎉 Kayıt başarılı, hesabınıza giriş yapıldı!");
        } else {
          setMesaj("Kayıt oluşturuldu. E-posta doğrulama bağlantısını kontrol edin.");
        }
      }
    } catch (err) {
      setHata(err?.message || "İşlem sırasında bir hata oluştu.");
    } finally {
      setIslemSuruyor(false);
    }
  };

  // Misafir olarak devam etme
  const handleMisafirGiris = () => {
    setHata("");
    setMesaj("");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(MISAFIR_KEY, "1");
    }
    setMisafirMi(true);
    bildirimGoster("👋 Misafir moduna geçildi.");
  };

  // Oturumu kapatıp /cikis sayfasına yönlendirme
  const handleCikis = async () => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(MISAFIR_KEY);
      }
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Çıkış hatası:", err);
    } finally {
      router.push("/cikis");
      router.refresh();
    }
  };

  // Sipariş özetlerini temizler
  const handleOzetleriTemizle = () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(SIPARIS_OZET_KEY);
      window.dispatchEvent(new Event(VERI_GUNCELLENDI_EVENT));
    }
    setSiparisOzetleri([]);
    bildirimGoster("🧾 Sipariş özetleri temizlendi.");
  };

  if (yukleniyor) {
    return (
      <section className="mx-auto max-w-4xl px-6 py-12">
        <div className="h-52 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-12">
      {/* Sağ altta açılan bildirim kutusu */}
      {bildirim && (
        <div className="fixed right-6 bottom-6 z-50 rounded-2xl bg-zinc-900 px-4 py-3 text-xs font-semibold text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
          {bildirim}
        </div>
      )}

      <div className="mb-8 border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <h1 className="text-3xl font-bold tracking-tight">👤 Hesabım</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Oturum bilgilerinizi ve oluşturduğunuz sipariş özetlerini görüntüleyin.
        </p>
      </div>

      {/* Giriş yapılmış veya misafir modundaysa profil kartı + sipariş özetleri */}
      {kullanici || misafirMi ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {kullanici ? "Üye Hesabı" : "Misafir Modu"}
                </span>
                <h2 className="mt-2 text-xl font-bold">
                  {kullanici ? kullanici.email : "Misafir Kullanıcı"}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCikis}
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                ⏻ Çıkış Yap
              </button>
            </div>
          </div>

          {/* Sipariş Özetlerim bölümü */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800">
              <div>
                <h2 className="text-lg font-bold">🧾 Sipariş Özetim</h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Sepette tamamlanan sipariş özetleri burada listelenir.
                </p>
              </div>

              {siparisOzetleri.length > 0 && (
                <button
                  type="button"
                  onClick={handleOzetleriTemizle}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Temizle
                </button>
              )}
            </div>

            {siparisOzetleri.length === 0 ? (
              <p className="rounded-xl bg-zinc-50 p-4 text-xs text-zinc-500 dark:bg-zinc-800/50">
                Henüz kayıtlı bir sipariş özeti bulunmuyor.
              </p>
            ) : (
              <div className="space-y-3.5">
                {siparisOzetleri.map((ozet) => (
                  <div
                    key={ozet.id}
                    className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        #{ozet.id} • {ozet.tarih}
                      </span>
                      <span className="font-bold text-emerald-600">
                        {ozet.toplamAdet} adet • {ozet.genelToplam} ₺
                      </span>
                    </div>

                    {Array.isArray(ozet.kalemler) && ozet.kalemler.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {ozet.kalemler.map((kalem, idx) => (
                          <span
                            key={`${ozet.id}-${kalem.id ?? idx}`}
                            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            {kalem.ad} × {kalem.adet}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Oturum açık değilse giriş / kayıt kartı */
        <div className="mx-auto max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-zinc-100 p-1 text-xs font-semibold dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => {
                setKip("giris");
                setHata("");
                setMesaj("");
              }}
              className={`rounded-lg py-2 transition ${
                kip === "giris"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500"
              }`}
            >
              🔑 Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => {
                setKip("kayit");
                setHata("");
                setMesaj("");
              }}
              className={`rounded-lg py-2 transition ${
                kip === "kayit"
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100"
                  : "text-zinc-500"
              }`}
            >
              ✨ Kayıt Ol
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                E-posta
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@mail.com"
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Şifre
              </label>
              <input
                type="password"
                value={sifre}
                onChange={(e) => setSifre(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-zinc-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>

            {hata && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                {hata}
              </p>
            )}

            {mesaj && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                {mesaj}
              </p>
            )}

            <button
              type="submit"
              disabled={islemSuruyor}
              className="w-full rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {islemSuruyor
                ? "Bekleniyor..."
                : kip === "giris"
                  ? "Giriş Yap"
                  : "Kayıt Ol"}
            </button>
          </form>

          <button
            type="button"
            onClick={handleMisafirGiris}
            className="mt-3 w-full rounded-xl border border-zinc-300 bg-white py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            👤 Misafir Olarak Devam Et
          </button>
        </div>
      )}
    </section>
  );
}