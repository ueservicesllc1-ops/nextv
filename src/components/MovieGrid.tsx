import { MovieCard } from '@/components/MovieCard';

type MovieGridProps = {
  movies: {
    id: string;
    title: string;
    posterUrl: string;
    year: number;
    durationMin: number;
    genres: { genre: { id: string; name: string } }[];
  }[];
};

export function MovieGrid({ movies }: MovieGridProps) {
  if (!movies.length) {
    return (
      <div className='rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-10 text-center text-sm text-zinc-400'>
        No hay peliculas para este filtro.
      </div>
    );
  }

  return <section className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>{movies.map((m) => <MovieCard key={m.id} movie={m} />)}</section>;
}

