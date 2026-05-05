import type { QuickMovieResult } from '@/lib/movie-source';

const DEFAULT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function firstMatch(html: string, re: RegExp) {
  const m = html.match(re);
  return m?.[1] ? decodeHtmlEntities(m[1].replace(/\s+/g, ' ').trim()) : '';
}

function metaOg(html: string, prop: string) {
  const esc = prop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const a = firstMatch(html, new RegExp(`<meta[^>]+property=["']${esc}["'][^>]*content=["']([^"']*)["']`, 'i'));
  if (a) return a;
  return firstMatch(html, new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${esc}["']`, 'i'));
}

function metaName(html: string, name: string) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const a = firstMatch(html, new RegExp(`<meta[^>]+name=["']${esc}["'][^>]*content=["']([^"']*)["']`, 'i'));
  if (a) return a;
  return firstMatch(html, new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+name=["']${esc}["']`, 'i'));
}

function pickYearFromText(text: string, fallback: number) {
  const m = text.match(/\b(19|20)\d{2}\b/);
  return m ? Number(m[0]) : fallback;
}

function parseIso8601Duration(raw: string): number | null {
  const s = raw.trim().toUpperCase();
  if (!s.startsWith('PT')) return null;
  let mins = 0;
  const h = s.match(/(\d+)H/);
  const m = s.match(/(\d+)M/);
  if (h) mins += Number(h[1]) * 60;
  if (m) mins += Number(m[1]);
  return mins > 0 ? mins : null;
}

function pickSchemaImage(img: unknown): string {
  if (typeof img === 'string') return img.trim();
  if (Array.isArray(img)) {
    for (const it of img) {
      const u = pickSchemaImage(it);
      if (u) return u;
    }
    return '';
  }
  if (img && typeof img === 'object' && img !== null && 'url' in img) {
    return pickSchemaImage((img as { url: unknown }).url);
  }
  return '';
}

function isMovieType(t: unknown): boolean {
  if (typeof t === 'string') return t.toLowerCase() === 'movie';
  if (Array.isArray(t)) return t.some((x) => String(x).toLowerCase() === 'movie');
  return false;
}

function collectMovieNodes(node: unknown, out: Record<string, unknown>[]) {
  if (node === null || node === undefined) return;
  if (Array.isArray(node)) {
    for (const item of node) collectMovieNodes(item, out);
    return;
  }
  if (typeof node !== 'object') return;
  const o = node as Record<string, unknown>;
  if (isMovieType(o['@type'])) out.push(o);
  if (o['@graph']) collectMovieNodes(o['@graph'], out);
  for (const key of Object.keys(o)) {
    if (key === '@context' || key === '@type') continue;
    collectMovieNodes(o[key], out);
  }
}

/** Texto tras "Descripción:" / "Descripcion:" en la ficha (prioridad sobre meta genérica). */
function extractLabeledDescription(html: string): string | null {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  const stripToText = (chunk: string) =>
    decodeHtmlEntities(
      chunk
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    );

  const lab = String.raw`Des(?:cripci(?:&oacute;|&#243;|[oó])n|cripcion)\s*:\s*`;

  const patterns: RegExp[] = [
    // <p>...<strong>Descripción:</strong> cuerpo...</p>
    new RegExp(
      String.raw`<p[^>]*>[\s\S]{0,800}?(?:<strong>|<b[^>]*>|span[^>]*>)\s*${lab}(?:</(?:strong|b)>\s*)?([\s\S]{15,8000}?)</p>`,
      'i'
    ),
    // <strong>Descripción:</strong> cuerpo (hasta cierre de bloque)
    new RegExp(
      String.raw`(?:<strong>|<b[^>]*>)\s*${lab}\s*</(?:strong|b)>\s*([\s\S]{15,8000}?)(?=</p>|</div>\s*<|</div>$|<h[1-6]\b)`,
      'i'
    ),
    // Label y texto en la misma línea de apertura
    new RegExp(String.raw`(?:<strong>|<b[^>]*>)?\s*${lab}\s*([^<]{15,4000})(?=<br\s*/?>\s*</p>|</p>)`, 'i'),
    // <dt>Descripción</dt><dd>...</dd>
    new RegExp(String.raw`<dt[^>]*>\s*${lab}\s*</dt>\s*<dd[^>]*>([\s\S]{15,8000}?)</dd>`, 'i')
  ];

  for (const re of patterns) {
    const m = withoutScripts.match(re);
    if (m?.[1]) {
      const text = stripToText(m[1]);
      if (text.length >= 15) return text.length > 2800 ? `${text.slice(0, 2800).trim()}…` : text;
    }
  }

  const flat = withoutScripts.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const stop =
    /\s+(?:Reparto|G[eé]nero|Genero|Trailers?|Tr[aá]iler|Ficha|Descargar|Torrent|Calidad|Tama[nñ]o|Idiomas|A[nñ]o|Duraci[oó]n|Director|Actores|Sinopsis)\s*:/i;
  const plain = new RegExp(String.raw`${lab}(.+)$`, 'i');
  const pm = flat.match(plain);
  if (pm?.[1]) {
    const cut = pm[1].split(stop)[0]?.trim() ?? pm[1].trim();
    const text = decodeHtmlEntities(cut.replace(/\s+/g, ' '));
    if (text.length >= 15) return text.length > 2800 ? `${text.slice(0, 2800).trim()}…` : text;
  }

  return null;
}

function pickOverview(html: string, primary: string): string {
  const labeled = extractLabeledDescription(html);
  if (labeled && labeled.length >= 15) return labeled;
  return primary.trim();
}

function titleFromSlugPath(pathname: string) {
  const m = pathname.match(/\/pelicula\/\d+\/([^/]+)\/?$/i);
  if (!m?.[1]) return '';
  try {
    return decodeURIComponent(m[1].replace(/-/g, ' ')).replace(/\+/g, ' ').trim();
  } catch {
    return m[1].replace(/-/g, ' ').trim();
  }
}

function scrapeRojotorrentMovie(html: string, pageUrl: string): Partial<QuickMovieResult> {
  const out: Partial<QuickMovieResult> = {};
  let poster = firstMatch(html, /src="(https:\/\/images\.weserv\.nl[^"]+)"/i);
  if (!poster) poster = firstMatch(html, /src='(https:\/\/images\.weserv\.nl[^']+)'/i);
  if (poster) out.posterUrl = poster;

  const h1 = firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i).replace(/<[^>]+>/g, '').trim();
  if (h1) out.title = h1;

  let urlObj: URL;
  try {
    urlObj = new URL(pageUrl);
  } catch {
    return out;
  }
  const slugTitle = titleFromSlugPath(urlObj.pathname);
  if (!out.title && slugTitle) out.title = slugTitle;

  const metaFallback = metaName(html, 'description') || metaOg(html, 'og:description');
  const desc = pickOverview(html, metaFallback);
  if (desc) out.overview = desc;
  if (!out.year) out.year = pickYearFromText(`${out.overview ?? ''} ${out.title ?? ''}`, new Date().getFullYear());

  return out;
}

function titleFromGrantorrentPath(pathname: string) {
  const m = pathname.match(/\/peliculas\/([^/]+)\/?$/i);
  if (!m?.[1]) return '';
  try {
    return decodeURIComponent(m[1].replace(/-/g, ' ')).trim();
  } catch {
    return m[1].replace(/-/g, ' ').trim();
  }
}

function scrapeGrantorrentMovie(html: string, pageUrl: string): Partial<QuickMovieResult> {
  const out: Partial<QuickMovieResult> = {};

  const h1 = firstMatch(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i).replace(/<[^>]+>/g, '').trim();
  if (h1) out.title = h1;

  let urlObj: URL | null = null;
  try {
    urlObj = new URL(pageUrl);
  } catch {
    urlObj = null;
  }
  if (!out.title && urlObj) {
    const fromPath = titleFromGrantorrentPath(urlObj.pathname);
    if (fromPath) out.title = fromPath;
  }

  // Prioriza OG para portada y resumen.
  const ogImage = metaOg(html, 'og:image');
  const ogDesc = metaOg(html, 'og:description') || metaName(html, 'description');
  if (ogImage) out.posterUrl = ogImage;
  if (ogDesc) out.overview = pickOverview(html, ogDesc);

  // Sinopsis visible en la ficha.
  const labeled = extractLabeledDescription(html);
  if (labeled) out.overview = labeled;

  // Fecha visible estilo: Jan. 07, 2026
  const dateLike = firstMatch(html, /([A-Za-z]{3,}\.?\s+\d{1,2},\s+(?:19|20)\d{2})/i);
  out.year = pickYearFromText(`${dateLike} ${out.title ?? ''} ${out.overview ?? ''}`, new Date().getFullYear());

  return out;
}

function mergeQuick(base: Partial<QuickMovieResult>, yearDefault: number): QuickMovieResult | null {
  const title = (base.title ?? '').trim();
  const posterUrl = (base.posterUrl ?? '').trim();
  if (!title || !posterUrl) return null;
  const year = typeof base.year === 'number' && base.year >= 1900 && base.year <= 2100 ? base.year : yearDefault;
  const overview = (base.overview ?? '').trim() || 'Sinopsis no disponible';
  const durationMin =
    typeof base.durationMin === 'number' && base.durationMin > 0 ? Math.round(base.durationMin) : 120;
  const genres = Array.isArray(base.genres) && base.genres.length ? base.genres : ['General'];
  return {
    sourceId: Math.floor(Math.random() * 1_000_000_000),
    title,
    overview,
    releaseDate: '',
    year,
    durationMin,
    posterUrl,
    genres
  };
}

/**
 * Extrae metadatos de una pagina de detalle de pelicula (JSON-LD Movie, Open Graph, o heuristica RojoTorrent).
 */
export async function scrapeSingleMovieFromUrl(pageUrl: string): Promise<QuickMovieResult | null> {
  const trimmed = pageUrl.trim();
  if (!trimmed) return null;

  let urlObj: URL;
  try {
    urlObj = new URL(trimmed);
  } catch {
    return null;
  }
  if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') return null;

  const host = urlObj.hostname.toLowerCase();
  const yearDefault = new Date().getFullYear();

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 20000);
  let html: string;
  try {
    const res = await fetch(trimmed, {
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'User-Agent': DEFAULT_UA,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8'
      }
    });
    if (!res.ok) {
      if (res.status === 403) {
        throw new Error('blocked-by-cloudflare');
      }
      throw new Error(`fetch-failed-${res.status}`);
    }
    html = await res.text();
    const low = html.toLowerCase();
    if (low.includes('__cf_chl_opt') || (low.includes('just a moment') && low.includes('cloudflare'))) {
      throw new Error('blocked-by-cloudflare');
    }
  } catch (err) {
    if (err instanceof Error && err.message) {
      throw err;
    }
    throw new Error('fetch-failed');
  } finally {
    clearTimeout(t);
  }

  const partial: Partial<QuickMovieResult> = {};

  const ldBlocks = Array.from(html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi));
  for (const match of ldBlocks) {
    const raw = match[1]?.trim();
    if (!raw) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      continue;
    }
    const movies: Record<string, unknown>[] = [];
    collectMovieNodes(parsed, movies);
    for (const m of movies) {
      const name = typeof m.name === 'string' ? m.name.trim() : '';
      const image = pickSchemaImage(m.image);
      if (!name || !image) continue;
      const descRaw =
        (typeof m.description === 'string' ? m.description : '') ||
        (typeof m.abstract === 'string' ? m.abstract : '');
      const descLd = descRaw ? decodeHtmlEntities(descRaw.replace(/\s+/g, ' ').trim()) : '';
      const overview = pickOverview(html, descLd);
      const datePublished = typeof m.datePublished === 'string' ? m.datePublished : '';
      const durationRaw = typeof m.duration === 'string' ? m.duration : '';
      let genres: string[] = [];
      const g = m.genre;
      if (typeof g === 'string') genres = [g];
      else if (Array.isArray(g)) genres = g.map((x) => String(x).trim()).filter(Boolean);
      const year = pickYearFromText(`${datePublished} ${name}`, yearDefault);
      const dm = parseIso8601Duration(durationRaw) ?? 120;
      return mergeQuick(
        {
          title: name,
          posterUrl: image,
          overview,
          year,
          durationMin: dm,
          genres
        },
        year
      );
    }
  }

  const ogTitle = metaOg(html, 'og:title');
  const ogImage = metaOg(html, 'og:image');
  const ogDesc = metaOg(html, 'og:description');
  const twImage = metaName(html, 'twitter:image') || firstMatch(html, /<meta[^>]+name=["']twitter:image["'][^>]*content=["']([^"']+)"/i);

  if (ogTitle) partial.title = ogTitle.split('|')[0].split(' - ')[0].trim();
  if (ogImage) partial.posterUrl = ogImage;
  else if (twImage) partial.posterUrl = twImage;
  if (ogDesc) partial.overview = ogDesc;

  const pageTitle = firstMatch(html, /<title>([\s\S]*?)<\/title>/i)
    .split('|')[0]
    .split(' - ')[0]
    .trim();
  if (!partial.title && pageTitle) partial.title = pageTitle;

  const metaDesc = metaName(html, 'description');
  if (!partial.overview && metaDesc) partial.overview = metaDesc;

  if (!partial.year) partial.year = pickYearFromText(`${partial.overview ?? ''} ${partial.title ?? ''}`, yearDefault);

  if (host.includes('rojotorrent.com')) {
    const rt = scrapeRojotorrentMovie(html, trimmed);
    if (rt.posterUrl) partial.posterUrl = rt.posterUrl;
    if (rt.title) partial.title = rt.title;
    if (rt.overview) partial.overview = rt.overview;
    if (rt.year) partial.year = rt.year;
  }

  if (host.includes('grantorrent.org')) {
    const gt = scrapeGrantorrentMovie(html, trimmed);
    if (gt.posterUrl) partial.posterUrl = gt.posterUrl;
    if (gt.title) partial.title = gt.title;
    if (gt.overview) partial.overview = gt.overview;
    if (gt.year) partial.year = gt.year;
  }

  const labeledOnly = extractLabeledDescription(html);
  if (labeledOnly) partial.overview = labeledOnly;

  return mergeQuick(partial, typeof partial.year === 'number' ? partial.year : yearDefault);
}
