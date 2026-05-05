'use client';

export type R2OverlayState =
  | null
  | { phase: 'signing'; label: string }
  | { phase: 'uploading'; label: string; percent: number; loaded: number; total: number };

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function R2UploadOverlay({ state }: { state: R2OverlayState }) {
  if (!state) return null;

  return (
    <div
      className='fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/90 p-4 backdrop-blur-sm'
      role='alertdialog'
      aria-busy='true'
      aria-live='polite'
      aria-label='Subida en curso'
    >
      <div className='w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-900 p-6 shadow-2xl'>
        <div className='flex gap-4'>
          <div
            className='mt-1 h-11 w-11 shrink-0 animate-spin rounded-full border-2 border-zinc-600 border-t-red-500'
            aria-hidden
          />
          <div className='min-w-0 flex-1'>
            <p className='text-sm font-semibold text-zinc-100'>{state.label}</p>
            {state.phase === 'signing' && (
              <p className='mt-2 text-xs text-zinc-400'>Conectando con el almacenamiento (URL firmada)…</p>
            )}
            {state.phase === 'uploading' && (
              <>
                <div className='mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800'>
                  <div
                    className='h-full rounded-full bg-gradient-to-r from-red-600 to-red-500 transition-[width] duration-150 ease-out'
                    style={{ width: `${Math.min(100, state.percent)}%` }}
                  />
                </div>
                <p className='mt-2 font-mono text-xs text-zinc-400'>
                  {formatBytes(state.loaded)} / {formatBytes(state.total)} · {state.percent}%
                </p>
                <p className='mt-1 text-xs text-zinc-500'>
                  El archivo va directo del navegador a R2; no cierres esta pestaña.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
