import Link from 'next/link';

type HeroBannerProps = {
  movie: {
    id: string;
    title: string;
    description: string;
    posterUrl: string;
    year: number;
    durationMin: number;
    genres: { genre: { id: string; name: string } }[];
  };
};

export function HeroBanner({ movie }: HeroBannerProps) {
  return (
    <section className='relative mb-10 overflow-hidden rounded-2xl border border-zinc-800/80'>
      <div className='absolute inset-0'>
        <img src={movie.posterUrl} alt={movie.title} className='h-full w-full object-cover opacity-60' />
        <div className='absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/20' />
        <div className='absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent' />
      </div>

      <div className='relative z-10 flex min-h-[420px] max-w-2xl flex-col justify-end gap-4 p-8 md:p-12'>
        <p className='text-xs font-semibold uppercase tracking-[0.35em] text-zinc-300'>Pelicula destacada</p>
        <h1 className='text-4xl font-extrabold leading-tight text-white md:text-6xl'>{movie.title}</h1>
        <p className='line-clamp-3 max-w-xl text-sm text-zinc-200 md:text-base'>{movie.description}</p>
        <p className='text-sm text-zinc-300'>
          {movie.year} • {movie.durationMin} min • {movie.genres.map((g) => g.genre.name).join(' • ')}
        </p>
        <div className='mt-2 flex flex-wrap gap-3'>
          <Link
            href={`/movies/${movie.id}/watch`}
            className='rounded-md bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-950/40 hover:bg-red-500'
          >
            Reproducir
          </Link>
          <Link
            href={`/movies/${movie.id}`}
            className='rounded-md bg-zinc-200/20 px-6 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-zinc-200/30'
          >
            Mas informacion
          </Link>
        </div>
      </div>
    </section>
  );
}
