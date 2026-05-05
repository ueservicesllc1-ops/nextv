'use client';

import { deleteMovieAction } from '@/app/admin/actions/movies';

type AdminDeleteMovieActionsProps = {
  movieId: string;
  title: string;
};

export function AdminDeleteMovieActions({ movieId, title }: AdminDeleteMovieActionsProps) {
  return (
    <div className='flex flex-wrap gap-2'>
      <form
        action={deleteMovieAction}
        onSubmit={(e) => {
          const ok = window.confirm(`Borrar "${title}" solo de NextTV (DB)?`);
          if (!ok) e.preventDefault();
        }}
      >
        <input type='hidden' name='movieId' value={movieId} />
        <input type='hidden' name='deleteMode' value='next-only' />
        <button type='submit' className='rounded border border-red-700/70 px-2 py-1 text-xs text-red-200 hover:bg-red-950/40'>
          Borrar NextTV
        </button>
      </form>

      <form
        action={deleteMovieAction}
        onSubmit={(e) => {
          const ok = window.confirm(`Borrar "${title}" de NextTV + R2 (video/poster)?`);
          if (!ok) e.preventDefault();
        }}
      >
        <input type='hidden' name='movieId' value={movieId} />
        <input type='hidden' name='deleteMode' value='next-r2' />
        <button type='submit' className='rounded border border-red-600 bg-red-900/40 px-2 py-1 text-xs font-semibold text-red-100 hover:bg-red-800/50'>
          Borrar NextTV + R2
        </button>
      </form>
    </div>
  );
}

