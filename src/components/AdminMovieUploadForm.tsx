'use client';

import { useMemo, useState } from 'react';
import { createMovieAction } from '@/app/admin/actions/movies';
import { R2UploadOverlay, type R2OverlayState } from '@/components/R2UploadOverlay';
import { checkVideoFileHasAudio } from '@/lib/client-video-audio-check';
import { uploadFileToR2Presigned } from '@/lib/r2-presigned-upload';
import { getFileExtension, getUnsupportedFormatMessage, isLikelyUnsupportedForBrowser } from '@/lib/video-format';

type UploadState = 'idle' | 'uploading' | 'done' | 'error';

type VideoSlot = {
  label: string;
  shortLabel: string;
  fieldName: 'videoKey' | 'videoKey360' | 'videoKey720' | 'videoKey1080';
  hint: string;
};

const VIDEO_VARIANT_TAG: Record<VideoSlot['fieldName'], string> = {
  videoKey: 'main',
  videoKey360: '360p',
  videoKey720: '720p',
  videoKey1080: '1080p'
};

const VIDEO_SLOTS: VideoSlot[] = [
  {
    label: 'Un solo archivo (opcional si subes calidades abajo)',
    shortLabel: 'Archivo unico',
    fieldName: 'videoKey',
    hint: 'Sirve como unica fuente o como archivo extra junto a 720/1080.'
  },
  {
    label: '360p (opcional)',
    shortLabel: '360p',
    fieldName: 'videoKey360',
    hint: 'Exporta en tu PC (HandBrake, etc.) y sube el MP4.'
  },
  {
    label: '720p (opcional)',
    shortLabel: '720p',
    fieldName: 'videoKey720',
    hint: 'Recomendado para buena calidad en la mayoria de pantallas.'
  },
  {
    label: '1080p (opcional)',
    shortLabel: '1080p',
    fieldName: 'videoKey1080',
    hint: 'Mejor detalle; el reproductor elige inicio segun tu conexion si hay varias.'
  }
];

export function AdminMovieUploadForm() {
  const [title, setTitle] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [posterState, setPosterState] = useState<UploadState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<R2OverlayState>(null);
  const [videoAudioIssue, setVideoAudioIssue] = useState<string | null>(null);

  const [keys, setKeys] = useState<Record<VideoSlot['fieldName'], string>>({
    videoKey: '',
    videoKey360: '',
    videoKey720: '',
    videoKey1080: ''
  });
  const [videoStates, setVideoStates] = useState<Record<VideoSlot['fieldName'], UploadState>>({
    videoKey: 'idle',
    videoKey360: 'idle',
    videoKey720: 'idle',
    videoKey1080: 'idle'
  });

  const draftId = useMemo(() => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, []);

  const hasAnyVideo =
    Boolean(keys.videoKey.trim()) ||
    Boolean(keys.videoKey360.trim()) ||
    Boolean(keys.videoKey720.trim()) ||
    Boolean(keys.videoKey1080.trim());

  const anyVideoUploading = VIDEO_SLOTS.some((s) => videoStates[s.fieldName] === 'uploading');

  const setKey = (field: VideoSlot['fieldName'], value: string) => {
    setKeys((k) => ({ ...k, [field]: value }));
  };

  const setVState = (field: VideoSlot['fieldName'], st: UploadState) => {
    setVideoStates((v) => ({ ...v, [field]: st }));
  };

  const onVideoPicked = async (file: File, slot: VideoSlot) => {
    const ext = getFileExtension(file.name);
    if (isLikelyUnsupportedForBrowser(ext)) {
      setVState(slot.fieldName, 'error');
      setKey(slot.fieldName, '');
      setError(`${slot.shortLabel}: ${getUnsupportedFormatMessage(ext)}`);
      return;
    }
    setVState(slot.fieldName, 'uploading');
    setError(null);
    setVideoAudioIssue(null);
    try {
      const audioCheck = await checkVideoFileHasAudio(file);
      if (audioCheck.hasAudio === false) {
        setVState(slot.fieldName, 'error');
        setKey(slot.fieldName, '');
        setVideoAudioIssue(`(${slot.shortLabel}) Este archivo no trae pista de audio.`);
        return;
      }
      if (audioCheck.hasAudio === null && audioCheck.reason) {
        setVideoAudioIssue(`(${slot.shortLabel}) ${audioCheck.reason}`);
      }
      const uploaded = await uploadFileToR2Presigned({
        file,
        kind: 'video',
        draftId,
        title: title || 'movie',
        videoVariant: VIDEO_VARIANT_TAG[slot.fieldName],
        onProgress: (p) => {
          if (p.phase === 'signing') {
            setOverlay({ phase: 'signing', label: `Preparando subida (${slot.shortLabel})…` });
            return;
          }
          setOverlay({
            phase: 'uploading',
            label: `Subiendo ${slot.shortLabel} a R2…`,
            percent: p.percent,
            loaded: p.loaded,
            total: p.total
          });
        }
      });
      setKey(slot.fieldName, uploaded.key);
      setVState(slot.fieldName, 'done');
    } catch (err) {
      setVState(slot.fieldName, 'error');
      setKey(slot.fieldName, '');
      setError(err instanceof Error ? err.message : 'Error subiendo video');
    } finally {
      setOverlay(null);
    }
  };

  return (
    <form action={createMovieAction} className='mt-6 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
      <input name='title' required placeholder='Titulo' value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea name='description' required placeholder='Descripcion' rows={5} className='w-full' />
      <div className='grid gap-4 md:grid-cols-2'>
        <input name='year' type='number' min={1900} max={2100} required placeholder='Ano' />
        <input name='durationMin' type='number' min={1} required placeholder='Duracion en minutos' />
      </div>
      <input name='genres' required placeholder='Generos separados por coma. Ej: Accion, Drama' />

      <div className='space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4'>
        <label className='block text-sm font-medium text-zinc-200'>Poster de la pelicula</label>
        <input
          type='file'
          accept='image/*'
          required
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              setPosterState('uploading');
              setError(null);
              const uploaded = await uploadFileToR2Presigned({
                file,
                kind: 'poster',
                draftId,
                title: title || 'movie',
                onProgress: (p) => {
                  if (p.phase === 'signing') {
                    setOverlay({ phase: 'signing', label: 'Preparando subida de poster…' });
                    return;
                  }
                  setOverlay({
                    phase: 'uploading',
                    label: 'Subiendo poster a R2…',
                    percent: p.percent,
                    loaded: p.loaded,
                    total: p.total
                  });
                }
              });
              setPosterUrl(uploaded.publicUrl ?? '');
              setPosterState('done');
            } catch (err) {
              setPosterState('error');
              setError(err instanceof Error ? err.message : 'Error subiendo poster');
            } finally {
              setOverlay(null);
            }
          }}
        />
        <p className='text-xs text-zinc-400'>
          {posterState === 'uploading' && 'Subiendo poster a R2...'}
          {posterState === 'done' && 'Poster subido correctamente'}
          {posterState === 'error' && 'Error al subir poster'}
        </p>
      </div>

      <div className='space-y-4 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4'>
        <div>
          <h3 className='text-sm font-medium text-zinc-200'>Videos en R2</h3>
          <p className='mt-1 text-xs text-zinc-400'>
            Prepara los MP4 en tu PC (HandBrake, Shutter Encoder, etc.). Sube solo 720, solo 1080, o varias: si hay una sola fuente se usa
            esa; si hay varias, el reproductor elige un inicio segun la conexion y puedes cambiar la calidad en pantalla.
          </p>
        </div>
        {VIDEO_SLOTS.map((slot) => (
          <div key={slot.fieldName} className='space-y-1 border-t border-zinc-800/80 pt-3 first:border-t-0 first:pt-0'>
            <label className='block text-sm font-medium text-zinc-300'>{slot.label}</label>
            <p className='text-xs text-zinc-500'>{slot.hint}</p>
            <input
              type='file'
              accept='video/*'
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void onVideoPicked(file, slot);
              }}
            />
            <p className='text-xs text-zinc-400'>
              {videoStates[slot.fieldName] === 'uploading' && `Subiendo ${slot.shortLabel}...`}
              {videoStates[slot.fieldName] === 'done' && `${slot.shortLabel} listo`}
              {videoStates[slot.fieldName] === 'error' && `Error en ${slot.shortLabel}`}
            </p>
            <input type='hidden' name={slot.fieldName} value={keys[slot.fieldName]} />
          </div>
        ))}
      </div>

      {error && <p className='rounded-md border border-red-700 bg-red-950/30 p-2 text-xs text-red-300'>{error}</p>}
      {videoAudioIssue && (
        <p className='rounded-md border border-amber-700 bg-amber-950/30 p-2 text-xs text-amber-200'>{videoAudioIssue}</p>
      )}

      <input type='hidden' name='posterUrl' value={posterUrl} />

      <button
        type='submit'
        disabled={!posterUrl || !hasAnyVideo || anyVideoUploading || posterState === 'uploading'}
        className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-50'
      >
        Crear pelicula
      </button>
      <R2UploadOverlay state={overlay} />
    </form>
  );
}
