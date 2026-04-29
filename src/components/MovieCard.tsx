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
    <Link
      href={`/movies/${movie.id}`}
      className='group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 transition hover:-translate-y-1 hover:border-zinc-600'
    >
      <div className='aspect-[2/3] overflow-hidden bg-zinc-800'>
        <img
          src={movie.posterUrl}
          alt={movie.title}
          className='h-full w-full object-cover transition duration-500 group-hover:scale-105'
        />
      </div>
      <div className='space-y-2 p-4'>
        <h3 className='line-clamp-1 text-sm font-semibold'>{movie.title}</h3>
        <p className='text-xs text-zinc-400'>
          {movie.year} • {movie.durationMin} min
        </p>
        <div className='flex flex-wrap gap-1'>
          {movie.genres.map(({ genre }) => (
            <span key={genre.id} className='rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300'>
              {genre.name}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

