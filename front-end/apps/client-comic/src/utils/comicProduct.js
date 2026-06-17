const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1608889175123-8ee362201f81?q=80&w=400&h=600&auto=format&fit=crop";

export function toSlug(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getImageUrl(thumbnail) {
  if (!thumbnail) return FALLBACK_COVER;
  if (thumbnail.startsWith("http")) return thumbnail;
  return `http://localhost:5000${thumbnail}`;
}

export function mapComicToProduct(comic) {
  const categoryName = comic?.category?.name || "Khác";
  return {
    id: comic?._id,
    slug: comic?.slug || comic?._id,
    title: comic?.name || "Chưa có tên truyện",
    author: comic?.author || "Đang cập nhật",
    image: getImageUrl(comic?.thumbnail),
    price: Number(comic?.price) || 0,
    oldPrice: Number(comic?.oldPrice) || null,
    category: toSlug(categoryName),
    categoryName,
    genres: (comic?.genres || [])
      .map((g) => toSlug(g?.name || g))
      .filter(Boolean),
  };
}
