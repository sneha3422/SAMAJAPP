const BASE_URL = 'https://aonapps.in:6070/SamajApi/api/FileUpload/GetImage/';

export function buildImgUrl(image?: string | null): string | null {
  if (!image) return null;
  return image.startsWith('http') ? image : `${BASE_URL}${image}`;
}
