const cloudinaryUploadPattern = /^(https:\/\/res\.cloudinary\.com\/[^/?#]+\/image\/upload\/)(.+)$/i;
const cloudinaryTransformationPattern =
  /(?:^|,)(?:f_auto|q_auto|w_\d+|c_(?:limit|fill|scale|thumb))(?:,|$)/;

function cloudinaryUploadParts(source: string): RegExpMatchArray | null {
  const match = source.match(cloudinaryUploadPattern);
  if (!match) return null;

  const firstPathSegment = match[2].split('/')[0];
  return cloudinaryTransformationPattern.test(firstPathSegment) ? null : match;
}

export function cloudinaryImageUrl(source: string, width: number): string {
  const match = cloudinaryUploadParts(source);
  if (!match) return source;
  if (!Number.isSafeInteger(width) || width < 1) {
    throw new RangeError('El ancho de la imagen debe ser un entero positivo.');
  }

  return `${match[1]}f_auto,q_auto,w_${width},c_limit/${match[2]}`;
}

export function cloudinaryImageSrcset(source: string, widths: readonly number[]): string | null {
  if (!cloudinaryUploadParts(source) || widths.length === 0) return null;

  return widths.map((width) => `${cloudinaryImageUrl(source, width)} ${width}w`).join(', ');
}
