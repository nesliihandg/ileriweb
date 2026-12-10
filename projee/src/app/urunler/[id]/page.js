import UrunDetayPaneli from "@/components/UrunDetayPaneli"; // Detay bileşeni

export default async function UrunDetaySayfasi({ params }) {
  const { id } = await params;

  return (
    <main>
      <UrunDetayPaneli urunId={id} />
    </main>
  );
}