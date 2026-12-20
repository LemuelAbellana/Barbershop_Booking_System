import { galleryItems } from "./galleryItems";
import { PhotoPlaceholder } from "./PhotoPlaceholder";

/** Six square tiles for the home page. The link to /gallery sits in the section heading. */
export function GalleryStrip() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {galleryItems.slice(0, 6).map((item) => (
        <li key={item.caption} data-animate="gallery-item">
          <PhotoPlaceholder
            alt={`${item.caption} (placeholder photo)`}
            ratio="1 / 1"
            className="grayscale"
          />
        </li>
      ))}
    </ul>
  );
}
