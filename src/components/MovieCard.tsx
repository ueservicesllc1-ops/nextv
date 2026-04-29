import Link from 'next/link';

type MovieCardProps = {
  movie: {
    id: string;
    title: string;
    posterUrl: string;
    year: number;
    durationMin: number;
    genres: { genre: { id: string; name: string } }[];
  };
};

export function MovieCard({ movie }: MovieCardProps) {
  return (
    <article className='group relative overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50'>
      <Link href={`/movies/${movie.id}`} className='block aspect-[2/3] overflow-hidden bg-zinc-800'>
        <img
          src={movie.posterUrl}
          alt={movie.title}
          className='h-full w-full object-cover transition duration-500 group-hover:scale-110'
        />
        <div className='absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-80 transition group-hover:opacity-100' />
      </Link>
      <div className='absolute inset-x-0 bottom-0 z-30 space-y-2 p-4'>
        <h3 className='line-clamp-1 text-base font-semibold text-white'>
          <Link href={`/movies/${movie.id}`}>{movie.title}</Link>
        </h3>
        <p className='text-xs text-zinc-300'>
          {movie.year} • {movie.durationMin} min
        </p>
        <div className='flex flex-wrap gap-1 pb-1'>
          {movie.genres.map(({ genre }) => (
            <span key={genre.id} className='rounded-full bg-zinc-900/85 px-2 py-0.5 text-[10px] text-zinc-200'>
              {genre.name}
            </span>
          ))}
        </div>
        <div className='flex gap-2 opacity-0 transition group-hover:opacity-100'>
          <Link
            href={`/movies/${movie.id}/watch`}
            className='rounded bg-red-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-red-500'
          >
            Play
          </Link>
          <Link
            href={`/movies/${movie.id}`}
            className='rounded bg-zinc-200/20 px-3 py-1 text-[11px] font-semibold text-white hover:bg-zinc-200/30'
          >
            Info
          </Link>
        </div>
      </div>
    </article>
  );
}

