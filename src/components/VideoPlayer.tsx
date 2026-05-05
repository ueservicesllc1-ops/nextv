'use client';

import Hls from 'hls.js';
import { useEffect, useRef, useState } from 'react';
import { getFileExtension, getUnsupportedFormatMessage, isLikelyUnsupportedForBrowser } from '@/lib/video-format';
import { pickInitialVariantIndex } from '@/lib/movie-video-variants';

type VideoPlayerProps = {
  movieId: string;
  className?: string;
};

type PlayVariantJson = { label: string; url: string; type: 'file' | 'hls'; hint: number };

function bufferSecondsAhead(video: HTMLVideoElement): number {
  const { buffered, currentTime } = video;
  if (!buffered.length) return 0;
  return Math.max(0, buffered.end(buffered.length - 1) - currentTime);
}

export function VideoPlayer({ movieId, className }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const multiVariantsRef = useRef<PlayVariantJson[] | null>(null);
  const activeIdxRef = useRef(0);

  const [src, setSrc] = useState<string | null>(null);
  const [srcType, setSrcType] = useState<'file' | 'hls'>('file');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUnmute, setShowUnmute] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isHlsAdaptive, setIsHlsAdaptive] = useState(false);
  const [multiVariants, setMultiVariants] = useState<PlayVariantJson[] | null>(null);
  const [activeVariantIndex, setActiveVariantIndex] = useState(0);
  const [abrNotice, setAbrNotice] = useState<string | null>(null);

  multiVariantsRef.current = multiVariants;
  activeIdxRef.current = activeVariantIndex;

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        setMultiVariants(null);
        const res = await fetch(`/api/movies/${movieId}/play`, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error('No se pudo generar URL firmada');
        }
        const data = (await res.json()) as
          | { url: string; type?: 'file' | 'hls' }
          | { type: 'multi'; variants: PlayVariantJson[] };

        if ('variants' in data && data.type === 'multi') {
          const variants = data.variants;
          if (!variants.length) throw new Error('Sin fuentes de video');
          setMultiVariants(variants);
          const idx = pickInitialVariantIndex(variants);
          activeIdxRef.current = idx;
          setActiveVariantIndex(idx);
          const v = variants[idx];
          setSrc(v.url);
          setSrcType(v.type === 'hls' ? 'hls' : 'file');
        } else {
          const single = data as { url: string; type?: 'file' | 'hls' };
          setSrc(single.url);
          setSrcType(single.type === 'hls' ? 'hls' : 'file');
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error inesperado');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [movieId]);

  /** Varias calidades en MP4: bajar/subir solo automatico (sin botones). No depender de `src`: si no, cada cambio de calidad reinicia el efecto. */
  useEffect(() => {
    if (loading) return;
    const variants = multiVariants;
    if (!variants || variants.length <= 1) return;
    if (!variants.every((v) => v.type === 'file')) return;

    const video = videoRef.current;
    if (!video) return;

    let stallTimer: ReturnType<typeof setTimeout> | null = null;
    let lastSwitchAt = 0;
    let lastUpProbeAt = 0;
    let noticeTimer: ReturnType<typeof setTimeout> | null = null;

    const MIN_MS_DOWN = 7000;
    const MIN_MS_UP = 16000;
    const STALL_MS = 1800;
    const UP_BUFFER_S = 16;
    const UP_PROBE_MS = 14000;

    const showNotice = (text: string) => {
      setAbrNotice(text);
      if (noticeTimer) clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => {
        setAbrNotice(null);
        noticeTimer = null;
      }, 4500);
    };

    const switchToIndex = (nextIdx: number, reason: 'down' | 'up') => {
      const list = multiVariantsRef.current;
      if (!list || nextIdx < 0 || nextIdx >= list.length) return;
      if (nextIdx === activeIdxRef.current) return;

      const now = Date.now();
      if (reason === 'down' && now - lastSwitchAt < MIN_MS_DOWN) return;
      if (reason === 'up' && now - lastSwitchAt < MIN_MS_UP) return;

      lastSwitchAt = now;
      pendingSeekRef.current = video.currentTime;
      const next = list[nextIdx];
      activeIdxRef.current = nextIdx;
      setActiveVariantIndex(nextIdx);
      setSrc(next.url);
      setSrcType('file');
      showNotice(reason === 'down' ? `Conexion lenta: ${next.label}` : `Mejor calidad: ${next.label}`);
    };

    const tryStepDown = () => {
      const i = activeIdxRef.current;
      const list = multiVariantsRef.current;
      if (!list || i >= list.length - 1) return;
      switchToIndex(i + 1, 'down');
    };

    const tryStepUp = () => {
      const i = activeIdxRef.current;
      if (i <= 0) return;
      if (bufferSecondsAhead(video) < UP_BUFFER_S) return;
      switchToIndex(i - 1, 'up');
    };

    const clearStall = () => {
      if (stallTimer) {
        clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const onWaitingOrStalled = () => {
      clearStall();
      stallTimer = setTimeout(() => {
        stallTimer = null;
        if (video.paused || video.ended) return;
        if (bufferSecondsAhead(video) > 6) return;
        tryStepDown();
      }, STALL_MS);
    };

    const onPlayingOrCanPlay = () => {
      clearStall();
    };

    const onTimeUpdate = () => {
      const now = Date.now();
      if (now - lastUpProbeAt < UP_PROBE_MS) return;
      lastUpProbeAt = now;
      if (video.paused || video.ended) return;
      tryStepUp();
    };

    video.addEventListener('waiting', onWaitingOrStalled);
    video.addEventListener('stalled', onWaitingOrStalled);
    video.addEventListener('playing', onPlayingOrCanPlay);
    video.addEventListener('canplay', onPlayingOrCanPlay);
    video.addEventListener('timeupdate', onTimeUpdate);

    return () => {
      clearStall();
      if (noticeTimer) clearTimeout(noticeTimer);
      video.removeEventListener('waiting', onWaitingOrStalled);
      video.removeEventListener('stalled', onWaitingOrStalled);
      video.removeEventListener('playing', onPlayingOrCanPlay);
      video.removeEventListener('canplay', onPlayingOrCanPlay);
      video.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [multiVariants, loading]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    setError(null);
    setIsHlsAdaptive(false);
    let hls: Hls | null = null;

    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => setIsBuffering(false);
    const onCanPlay = () => setIsBuffering(false);
    const onStalled = () => setIsBuffering(true);
    const onEnded = () => setIsBuffering(false);

    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('stalled', onStalled);
    video.addEventListener('ended', onEnded);

    const isHls = srcType === 'hls' || src.includes('.m3u8');
    const ext = getFileExtension(src);
    if (ext && isLikelyUnsupportedForBrowser(ext)) {
      setError(getUnsupportedFormatMessage(ext));
      setIsBuffering(false);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('stalled', onStalled);
      video.removeEventListener('ended', onEnded);
      return () => {};
    }
    if (isHls) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
        setIsHlsAdaptive(true);
      } else if (Hls.isSupported()) {
        hls = new Hls({
          capLevelToPlayerSize: true,
          startLevel: -1
        });
        hls.attachMedia(video);
        hls.on(Hls.Events.MEDIA_ATTACHED, () => {
          hls?.loadSource(src);
          setIsHlsAdaptive(true);
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setError('Error reproduciendo stream HLS.');
            hls?.destroy();
            hls = null;
          }
        });
      } else {
        video.src = src;
        setError('Tu navegador no soporta HLS adaptativo. Usa Chrome, Edge o Safari actual.');
      }
    } else {
      video.src = src;
    }

    const onVideoError = () => {
      setError('No se pudo reproducir este archivo en el navegador. Prueba MP4 (H.264/AAC).');
      setIsBuffering(false);
    };
    video.addEventListener('error', onVideoError);

    return () => {
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('stalled', onStalled);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onVideoError);
      if (hls) {
        hls.destroy();
      }
      video.removeAttribute('src');
      video.load();
    };
  }, [src, srcType]);

  if (loading) {
    return <div className='rounded-lg border border-zinc-800 bg-zinc-900 p-6 text-sm text-zinc-400'>Cargando video...</div>;
  }

  if (error || !src) {
    return <div className='rounded-lg border border-red-800 bg-red-950/40 p-6 text-sm text-red-300'>{error ?? 'No disponible'}</div>;
  }

  const multiMp4Abr =
    multiVariants && multiVariants.length > 1 && multiVariants.every((v) => v.type === 'file');

  return (
    <div className='space-y-2'>
      {abrNotice && (
        <p className='rounded-md border border-sky-800/60 bg-sky-950/40 px-3 py-2 text-xs text-sky-200'>{abrNotice}</p>
      )}
      <video
        ref={videoRef}
        className={className ?? 'aspect-video w-full rounded-xl border border-zinc-800 bg-black'}
        controls
        playsInline
        muted={false}
        preload='auto'
        onLoadedMetadata={() => {
          const el = videoRef.current;
          if (!el) return;
          if (el.muted || el.volume === 0) {
            el.muted = false;
            el.volume = 1;
          }
          setShowUnmute(el.muted || el.volume === 0);
          const seek = pendingSeekRef.current;
          if (seek != null && Number.isFinite(seek)) {
            el.currentTime = seek;
            pendingSeekRef.current = null;
          }
        }}
        onVolumeChange={() => {
          const el = videoRef.current;
          if (!el) return;
          setShowUnmute(el.muted || el.volume === 0);
        }}
      />
      {isBuffering && (
        <p className='rounded-md border border-zinc-700 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-200'>
          Buffering... ajustando calidad si hace falta.
        </p>
      )}
      {isHlsAdaptive && (
        <p className='text-xs text-emerald-300'>Calidad adaptativa (HLS): el reproductor cambia solo entre pistas.</p>
      )}
      {multiMp4Abr && (
        <p className='text-xs text-zinc-400'>
          Varias calidades MP4: el reproductor elige la inicial segun tu conexion y baja o sube solo si el buffer lo permite.
        </p>
      )}
      {showUnmute && (
        <div className='flex items-center justify-between gap-3 rounded-md border border-amber-700/40 bg-amber-950/20 px-3 py-2 text-xs text-amber-200'>
          <span>Audio desactivado en el navegador. Activalo para escuchar.</span>
          <button
            type='button'
            className='rounded-md bg-amber-600 px-2.5 py-1 font-semibold text-zinc-950 hover:bg-amber-500'
            onClick={() => {
              const el = videoRef.current;
              if (!el) return;
              el.muted = false;
              el.volume = 1;
              setShowUnmute(false);
            }}
          >
            Activar audio
          </button>
        </div>
      )}
      <p className='text-xs text-zinc-500'>
        Si el icono de audio sigue gris, ese archivo probablemente se subio sin pista de audio.
      </p>
    </div>
  );
}
