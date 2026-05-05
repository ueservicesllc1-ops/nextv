'use client';

import { useMemo, useState } from 'react';
import { R2UploadOverlay, type R2OverlayState } from '@/components/R2UploadOverlay';
import { checkVideoFileHasAudio } from '@/lib/client-video-audio-check';
import { uploadFileToR2Presigned } from '@/lib/r2-presigned-upload';
import { getFileExtension, getUnsupportedFormatMessage, isLikelyUnsupportedForBrowser } from '@/lib/video-format';

type UploadState = 'idle' | 'uploading' | 'done' | 'error';

type VideoSlot = {
  label: string;
  shortLabel: string;
  hiddenName: 'videoKey' | 'videoKey360' | 'videoKey720' | 'videoKey1080';
  hint: string;
};

const VIDEO_VARIANT_TAG: Record<VideoSlot['hiddenName'], string> = {
  videoKey: 'main',
  videoKey360: '360p',
  videoKey720: '720p',
  videoKey1080: '1080p'
};

const VIDEO_SLOTS: VideoSlot[] = [
  {
    label: 'Archivo unico (opcional si subes 720/1080 abajo)',
    shortLabel: 'Unico',
    hiddenName: 'videoKey',
    hint: 'Un solo MP4 o extra si ya tienes variantes por calidad.'
  },
  {
    label: '360p (opcional)',
    shortLabel: '360p',
    hiddenName: 'videoKey360',
    hint: 'Exporta en tu PC y sube el MP4.'
  },
  {
    label: '720p (opcional)',
    shortLabel: '720p',
    hiddenName: 'videoKey720',
    hint: ''
  },
  {
    label: '1080p (opcional)',
    shortLabel: '1080p',
    hiddenName: 'videoKey1080',
    hint: 'Con varias calidades el reproductor ajusta solo segun la conexion.'
  }
];

type AdminCurateMovieFormProps = {
  title: string;
  defaultDurationMin: number;
  defaultGenres: string[];
  availableGenres: string[];
  defaultDescription: string;
};

export function AdminCurateMovieForm({
  title,
  defaultDurationMin,
  defaultGenres,
  availableGenres,
  defaultDescription
}: AdminCurateMovieFormProps) {
  const [keys, setKeys] = useState({
    videoKey: '',
    videoKey360: '',
    videoKey720: '',
    videoKey1080: ''
  });
  const [videoStates, setVideoStates] = useState({
    videoKey: 'idle' as UploadState,
    videoKey360: 'idle' as UploadState,
    videoKey720: 'idle' as UploadState,
    videoKey1080: 'idle' as UploadState
  });
  const [error, setError] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<R2OverlayState>(null);
  const [videoAudioIssue, setVideoAudioIssue] = useState<string | null>(null);
  const draftId = useMemo(() => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, []);

  const hasAnyVideo =
    Boolean(keys.videoKey.trim()) ||
    Boolean(keys.videoKey360.trim()) ||
    Boolean(keys.videoKey720.trim()) ||
    Boolean(keys.videoKey1080.trim());

  const anyUploading = VIDEO_SLOTS.some((s) => videoStates[s.hiddenName] === 'uploading');

  const setKey = (field: VideoSlot['hiddenName'], value: string) => {
    setKeys((k) => ({ ...k, [field]: value }));
  };

  const setVState = (field: VideoSlot['hiddenName'], st: UploadState) => {
    setVideoStates((v) => ({ ...v, [field]: st }));
  };

  const onVideoPicked = async (file: File, slot: VideoSlot) => {
    const ext = getFileExtension(file.name);
    if (isLikelyUnsupportedForBrowser(ext)) {
      setVState(slot.hiddenName, 'error');
      setKey(slot.hiddenName, '');
      setError(`${slot.shortLabel}: ${getUnsupportedFormatMessage(ext)}`);
      return;
    }
    setVState(slot.hiddenName, 'uploading');
    setError(null);
    setVideoAudioIssue(null);
    try {
      const audioCheck = await checkVideoFileHasAudio(file);
      if (audioCheck.hasAudio === false) {
        setVState(slot.hiddenName, 'error');
        setKey(slot.hiddenName, '');
        setVideoAudioIssue(`(${slot.shortLabel}) Sin pista de audio en este archivo.`);
        return;
      }
      if (audioCheck.hasAudio === null && audioCheck.reason) {
        setVideoAudioIssue(`(${slot.shortLabel}) ${audioCheck.reason}`);
      }
      const uploaded = await uploadFileToR2Presigned({
        file,
        draftId,
        title,
        kind: 'video',
        videoVariant: VIDEO_VARIANT_TAG[slot.hiddenName],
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
      setKey(slot.hiddenName, uploaded.key);
      setVState(slot.hiddenName, 'done');
    } catch (err) {
      setVState(slot.hiddenName, 'error');
      setKey(slot.hiddenName, '');
      setError(err instanceof Error ? err.message : 'Error subiendo video');
    } finally {
      setOverlay(null);
    }
  };

  return (
    <>
      <div className='space-y-4 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4'>
        <div>
          <h3 className='text-sm font-medium text-zinc-200'>Videos (una o varias calidades)</h3>
          <p className='mt-1 text-xs text-zinc-500'>
            Sube desde el navegador directo a R2. Necesitas al menos un archivo. El archivo no pasa por Railway.
          </p>
        </div>

        {VIDEO_SLOTS.map((slot) => (
          <div key={slot.hiddenName} className='space-y-2 border-t border-zinc-800/80 pt-4 first:border-t-0 first:pt-0'>
            <label className='block text-sm font-medium text-zinc-300'>{slot.label}</label>
            {slot.hint ? <p className='text-xs text-zinc-500'>{slot.hint}</p> : null}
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
              {videoStates[slot.hiddenName] === 'uploading' && `Subiendo ${slot.shortLabel}...`}
              {videoStates[slot.hiddenName] === 'done' && `${slot.shortLabel} subido`}
              {videoStates[slot.hiddenName] === 'error' && `Error en ${slot.shortLabel}`}
            </p>
            <input type='hidden' name={slot.hiddenName} value={keys[slot.hiddenName]} />
          </div>
        ))}
      </div>

      <textarea
        name='description'
        required
        rows={4}
        defaultValue={defaultDescription}
        placeholder='Sinopsis de la pelicula'
        className='w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm'
      />

      <div className='grid gap-4 md:grid-cols-2'>
        <input
          name='durationMin'
          type='number'
          min={1}
          required
          defaultValue={defaultDurationMin}
          placeholder='Duracion en minutos'
        />
        <select
          name='genres'
          required
          multiple
          defaultValue={defaultGenres}
          className='min-h-32 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm'
        >
          {availableGenres.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      </div>
      <p className='text-xs text-zinc-500'>Mantén Ctrl (o Cmd en Mac) para seleccionar varios géneros.</p>

      {!hasAnyVideo && (
        <p className='rounded-md border border-amber-800/50 bg-amber-950/25 p-2 text-xs text-amber-200'>
          Sube al menos un video en cualquiera de las calidades de arriba.
        </p>
      )}

      {error && <p className='rounded-md border border-red-700 bg-red-950/30 p-2 text-xs text-red-300'>{error}</p>}
      {videoAudioIssue && (
        <p className='rounded-md border border-amber-700 bg-amber-950/30 p-2 text-xs text-amber-200'>{videoAudioIssue}</p>
      )}
      <button
        type='submit'
        disabled={!hasAnyVideo || anyUploading}
        className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-50'
      >
        Curar y publicar
      </button>
      <R2UploadOverlay state={overlay} />
    </>
  );
}
