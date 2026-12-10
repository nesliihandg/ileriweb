"use client"; // Supabase oturum kapatma ve localStorage temizliği için Client Component

import { useEffect, useState } from "react";
import Link from "next/link"; // Sayfa geçişleri için
import { createClient } from "@/lib/supabase/client"; // Supabase auth signOut işlemi için

// Hesabım bileşeninde misafir modunu tutan localStorage anahtarı
const MISAFIR_KEY = "hesabim_misafir_modu";

export default function CikisPaneli() {
  // Kullanıcıya çıkış işleminin durumunu gösteren mesaj
  const [durum, setDurum] = useState("⏳ Çıkış yapılıyor...");

  // Bileşen açıldığında misafir mod bayrağını siler ve Supabase oturumunu kapatır
  useEffect(() => {
    const oturumuKapat = async () => {
      try {
        localStorage.removeItem(MISAFIR_KEY);
        const supabase = createClient();
        await supabase.auth.signOut();
        setDurum("✅ Çıkış yapıldı. Dilerseniz tekrar giriş yapabilirsiniz.");
      } catch (err) {
        console.error("Çıkış hatası:", err);
        setDurum("✅ Oturum sonlandırıldı.");
      }
    };

    oturumuKapat();
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm sm:p-10 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-4xl">⏻</p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Çıkış Yapıldı</h1>
        <p className="mt-2.5 text-sm text-zinc-600 dark:text-zinc-400">
          {durum}
        </p>

        {/* Tekrar giriş veya ana sayfaya dönüş butonları */}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/hesabim"
            className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            🔑 Tekrar Giriş Yap
          </Link>

          <Link
            href="/"
            className="rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            🏠 Ana Sayfa
          </Link>
        </div>
      </div>
    </section>
  );
}