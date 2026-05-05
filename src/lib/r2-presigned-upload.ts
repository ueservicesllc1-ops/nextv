export type R2PresignedProgress =
  | { phase: 'signing' }
  | { phase: 'uploading'; percent: number; loaded: number; total: number };

function putToPresignedUrl(params: {
  url: string;
  body: Blob;
  contentType: string;
  onProgress?: (p: R2PresignedProgress) => void;
}): Promise<void> {
  const total = params.body.size;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', params.url);
    xhr.setRequestHeader('Content-Type', params.contentType);
    xhr.upload.onprogress = (ev) => {
      if (!params.onProgress) return;
      if (ev.lengthComputable && ev.total > 0) {
        const percent = Math.min(100, Math.round((100 * ev.loaded) / ev.total));
        params.onProgress({ phase: 'uploading', percent, loaded: ev.loaded, total: ev.total });
      } else if (total > 0) {
        const percent = Math.min(100, Math.round((100 * ev.loaded) / total));
        params.onProgress({ phase: 'uploading', percent, loaded: ev.loaded, total });
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        params.onProgress?.({ phase: 'uploading', percent: 100, loaded: total, total });
        resolve();
      } else {
        reject(
          new Error(
            `Fallo la subida a R2 (HTTP ${xhr.status}). Si en consola ves CORS, configura CORS en el bucket R2.`
          )
        );
      }
    };
    xhr.onerror = () => reject(new Error('Error de red al subir a R2 (revisa conexion o CORS).'));
    xhr.onabort = () => reject(new Error('Subida cancelada.'));
    xhr.send(params.body);
  });
}

/**
 * Cliente: pide URL firmada a nuestra API (solo JSON) y sube el archivo con PUT directo a R2.
 * `onProgress`: fase "signing" y luego porcentaje del PUT (vía XHR para poder medir avance).
 */
export async function uploadFileToR2Presigned(params: {
  file: File;
  draftId: string;
  title: string;
  kind: 'video' | 'poster';
  /** Solo video: distingue calidades (ej. main, 360p, 720p, 1080p) en la clave R2. */
  videoVariant?: string;
  onProgress?: (p: R2PresignedProgress) => void;
}): Promise<{ key: string; publicUrl: string | null }> {
  const contentType = params.file.type || 'application/octet-stream';
  const total = params.file.size;

  params.onProgress?.({ phase: 'signing' });

  const res = await fetch('/api/admin/r2/upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: params.file.name,
      contentType,
      kind: params.kind,
      draftId: params.draftId,
      title: params.title,
      ...(params.kind === 'video' && params.videoVariant
        ? { videoVariant: params.videoVariant }
        : {})
    })
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error || 'No se pudo crear la URL de subida');
  }

  const data = (await res.json()) as { uploadUrl: string; key: string; publicUrl: string | null };

  params.onProgress?.({ phase: 'uploading', percent: 0, loaded: 0, total });

  await putToPresignedUrl({
    url: data.uploadUrl,
    body: params.file,
    contentType,
    onProgress: params.onProgress
  });

  return { key: data.key, publicUrl: data.publicUrl };
}
