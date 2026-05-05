export function getFileExtension(nameOrUrl: string) {
  const clean = nameOrUrl.split('?')[0].split('#')[0];
  const idx = clean.lastIndexOf('.');
  if (idx < 0) return '';
  return clean.slice(idx + 1).toLowerCase();
}

export function isLikelyUnsupportedForBrowser(ext: string) {
  return ['avi', 'wmv', 'flv', 'mpeg', 'mpg'].includes(ext);
}

export function getUnsupportedFormatMessage(ext: string) {
  return `El formato .${ext} no suele reproducir en navegadores. Sube MP4 (H.264/AAC) o WebM para streaming web.`;
}

