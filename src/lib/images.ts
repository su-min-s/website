import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>(
  '/content/**/*.{jpg,jpeg,png,gif,webp,JPG,JPEG,PNG,GIF,WEBP}',
  { eager: true },
);

/** The picture `name` in `content/<folder>/`. */
export function picture(folder: string, name: string): ImageMetadata {
  const file = files[`/content/${folder}/${name}`];
  if (!file) throw new Error(`No picture called "${name}" in content/${folder}`);
  return file.default;
}
