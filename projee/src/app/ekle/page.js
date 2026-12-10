"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function TarifEkleSayfasi() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");
  const [mealType, setMealType] = useState("");
  const [servings, setServings] = useState("4");
  const [prepTimeMinutes, setPrepTimeMinutes] = useState("15");
  const [cookTimeMinutes, setCookTimeMinutes] = useState("20");
  const [caloriesPerServing, setCaloriesPerServing] = useState("250");
  const [rating, setRating] = useState("4.8");
  const [ingredientsText, setIngredientsText] = useState("");
  const [instructionsText, setInstructionsText] = useState("");

  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [basarili, setBasarili] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setHata("");
    setBasarili(false);

    if (!name.trim()) {
      setHata("Lütfen ürün veya tarif adını girin.");
      return;
    }

    setKaydediliyor(true);

    try {
      const supabase = createClient();

      const ingredients = ingredientsText
        .split(/\r?\n|,/)
        .map((item) => item.trim())
        .filter(Boolean);

      const instructions = instructionsText
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean);

      const yeniKayit = {
        name: name.trim(),
        price: price !== "" ? Number(price) : null,
        image: image.trim() || null,
        cuisine: cuisine.trim() || null,
        difficulty: difficulty.trim() || null,
        mealType: mealType.trim() ? [mealType.trim()] : null,
        servings: servings !== "" ? Number(servings) : 4,
        prepTimeMinutes: prepTimeMinutes !== "" ? Number(prepTimeMinutes) : 15,
        cookTimeMinutes: cookTimeMinutes !== "" ? Number(cookTimeMinutes) : 20,
        caloriesPerServing:
          caloriesPerServing !== "" ? Number(caloriesPerServing) : 250,
        rating: rating !== "" ? Number(rating) : 4.8,
        ingredients: ingredients.length > 0 ? ingredients : null,
        instructions: instructions.length > 0 ? instructions : null,
      };

      const { error: insertError } = await supabase
        .from("urunler")
        .insert([yeniKayit]);

      if (insertError) {
        setHata(`Kayıt eklenemedi: ${insertError.message}`);
        setKaydediliyor(false);
        return;
      }

      setBasarili(true);
      setKaydediliyor(false);

      setTimeout(() => {
        router.push("/urunler");
        router.refresh();
      }, 900);
    } catch (err) {
      console.error(err);
      setHata("Beklenmeyen bir hata oluştu.");
      setKaydediliyor(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">➕ Yeni Tarif / Ürün Ekle</h1>
          <p className="mt-1 text-xs text-zinc-500">
            Eklediğiniz kayıt doğrudan Supabase veritabanına işlenir ve listelerde görünür.
          </p>
        </div>

        <Link
          href="/urunler"
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          ← Tariflere Dön
        </Link>
      </div>

      {hata && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          ⚠️ {hata}
        </div>
      )}

      {basarili && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          ✅ Kayıt başarıyla eklendi! Ürünler sayfasına yönlendiriliyorsunuz...
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              🍽️ Tarif / Ürün Adı *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Truffle Mushroom Pasta"
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              💰 Fiyat (₺)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Örn: 65"
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold">
              🖼️ Görsel URL
            </label>
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 pt-5 sm:grid-cols-4 dark:border-zinc-800">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">🌍 Mutfak</label>
            <input
              type="text"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              placeholder="Italian"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">🎯 Zorluk</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">🍽️ Öğün</label>
            <input
              type="text"
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              placeholder="Dinner"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">⭐ Puan</label>
            <input
              type="number"
              min="0"
              max="5"
              step="0.1"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">👤 Kişi</label>
            <input
              type="number"
              min="1"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">⏱️ Hazırlık (dk)</label>
            <input
              type="number"
              min="0"
              value={prepTimeMinutes}
              onChange={(e) => setPrepTimeMinutes(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">🍳 Pişirme (dk)</label>
            <input
              type="number"
              min="0"
              value={cookTimeMinutes}
              onChange={(e) => setCookTimeMinutes(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">🔥 Kalori</label>
            <input
              type="number"
              min="0"
              value={caloriesPerServing}
              onChange={(e) => setCaloriesPerServing(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-zinc-100 pt-5 md:grid-cols-2 dark:border-zinc-800">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              🧺 Ingredients (Her satıra veya virgüle bir malzeme)
            </label>
            <textarea
              rows={5}
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              placeholder={"200g pasta\n100g parmesan\nOlive oil"}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              👨‍🍳 Instructions (Her satıra bir adım)
            </label>
            <textarea
              rows={5}
              value={instructionsText}
              onChange={(e) => setInstructionsText(e.target.value)}
              placeholder={"Boil pasta in salted water.\nSauté mushrooms.\nCombine and serve."}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/urunler"
            className="rounded-xl border border-zinc-300 px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
          >
            İptal
          </Link>
          <button
            type="submit"
            disabled={kaydediliyor}
            className="rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {kaydediliyor ? "⏳ Kaydediliyor..." : "💾 Kaydet"}
          </button>
        </div>
      </form>
    </main>
  );
}