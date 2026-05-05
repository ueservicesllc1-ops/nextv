'use client';

type AudioCheckResult = {
  hasAudio: boolean | null;
  reason?: string;
};

/**
 * Heuristica en navegador para detectar si un archivo de video trae audio.
 * Devuelve `null` cuando el navegador no permite determinarlo con confianza.
 */
export async function checkVideoFileHasAudio(file: File): Promise<AudioCheckResult> {
  if (!file.type.startsWith('video/')) {
    return { hasAudio: null, reason: 'El archivo no es de video.' };
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('No se pudo leer metadata del video.'));
    });

    const anyVideo = video as HTMLVideoElement & {
      mozHasAudio?: boolean;
      webkitAudioDecodedByteCount?: number;
      audioTracks?: { length: number };
    };

    if (anyVideo.audioTracks && typeof anyVideo.audioTracks.length === 'number') {
      return { hasAudio: anyVideo.audioTracks.length > 0 };
    }

    if (typeof anyVideo.mozHasAudio === 'boolean') {
      return { hasAudio: anyVideo.mozHasAudio };
    }

    // Safari/WebKit: intentar decodificar unos ms para medir bytes de audio.
    if (typeof anyVideo.webkitAudioDecodedByteCount === 'number') {
      try {
        await video.play();
        await new Promise((r) => setTimeout(r, 350));
      } catch {
        // Si el navegador bloquea play, seguimos con lo disponible.
      } finally {
        video.pause();
      }
      if (typeof anyVideo.webkitAudioDecodedByteCount === 'number') {
        return { hasAudio: anyVideo.webkitAudioDecodedByteCount > 0 };
      }
    }

    return {
      hasAudio: null,
      reason: 'No se pudo confirmar audio en este navegador. Revisa el archivo si dudas.'
    };
  } catch (err) {
    return {
      hasAudio: null,
      reason: err instanceof Error ? err.message : 'No se pudo validar el audio del archivo.'
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
