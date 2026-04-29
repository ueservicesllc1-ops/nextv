'use client';

import { useEffect, useState } from 'react';

type VideoPlayerProps = {
  movieId: string;
  className?: string;
};

export function VideoPlayer({ movieId, className }: VideoPlayerProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/movies/${movieId}/play`, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error('No se pudo generar URL firmada');
        }
        const data = (await res.json()) as { url: string };
        setSrc(data.url);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error inesperado');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [movieId]);

  if (loading) {
    return <div className='rounded-lg border border-zinc-800 bg-zinc-900 p-6 text-sm text-zinc-400'>Cargando video...</div>;
  }

  if (error || !src) {
    return <div className='rounded-lg border border-red-800 bg-red-950/40 p-6 text-sm text-red-300'>{error ?? 'No disponible'}</div>;
  }

  return (
    <video
      className={className ?? 'aspect-video w-full rounded-xl border border-zinc-800 bg-black'}
      controls
      playsInline
      src={src}
      preload='metadata'
    />
  );
}

