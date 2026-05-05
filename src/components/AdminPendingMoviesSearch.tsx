'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export type PendingMovieRow = {
  id: string;
  title: string;
  year: number;
  genreNames: string;
};

type AdminPendingMoviesSearchProps = {
  movies: PendingMovieRow[];
};

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function AdminPendingMoviesSearch({ movies }: AdminPendingMoviesSearchProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return movies;
    return movies.filter((m) => {
      const haystack = `${normalize(m.title)} ${m.year} ${normalize(m.genreNames)}`;
      return haystack.includes(q);
    });
  }, [movies, query]);

  return (
    <div className='space-y-3'>
      <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
        <label className='sr-only' htmlFor='admin-pending-search'>
          Buscar peliculas por curar
        </label>
        <input
          id='admin-pending-search'
          type='search'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='Buscar por titulo, año o genero...'
          autoComplete='off'
          className='w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 sm:max-w-md'
        />
        <p className='text-xs text-zinc-500'>
          Mostrando {filtered.length} de {movies.length}
        </p>
      </div>

      <div className='overflow-hidden rounded-xl border border-zinc-800'>
        <table className='w-full text-left text-sm'>
          <thead className='bg-zinc-900'>
            <tr>
              <th className='px-4 py-3'>Titulo</th>
              <th className='px-4 py-3'>Ano</th>
              <th className='px-4 py-3'>Generos</th>
              <th className='px-4 py-3'>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((movie) => (
              <tr key={movie.id} className='border-t border-zinc-800'>
                <td className='px-4 py-3'>{movie.title}</td>
                <td className='px-4 py-3'>{movie.year}</td>
                <td className='px-4 py-3'>{movie.genreNames}</td>
                <td className='px-4 py-3'>
                  <Link
                    href={`/admin/movies/${movie.id}/curate`}
                    className='rounded-md bg-amber-600 px-3 py-1 text-xs font-semibold hover:bg-amber-500'
                  >
                    Curar
                  </Link>
                </td>
              </tr>
            ))}
            {!movies.length && (
              <tr className='border-t border-zinc-800'>
                <td className='px-4 py-4 text-zinc-400' colSpan={4}>
                  No hay peliculas pendientes por curar.
                </td>
              </tr>
            )}
            {movies.length > 0 && filtered.length === 0 && (
              <tr className='border-t border-zinc-800'>
                <td className='px-4 py-4 text-zinc-400' colSpan={4}>
                  Ninguna pelicula coincide con la busqueda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
