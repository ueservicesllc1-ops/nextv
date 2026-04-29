import Link from 'next/link';

type FeaturedMovieProps = {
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

export function FeaturedMovie({ movie }: FeaturedMovieProps) {
  return (
    <section className='relative mb-8 overflow-hidden rounded-2xl border border-zinc-800'>
      <img src={movie.posterUrl} alt={movie.title} className='absolute inset-0 h-full w-full object-cover opacity-30' />
      <div className='absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/30' />

      <div className='relative z-10 max-w-3xl space-y-4 p-6 md:p-10'>
        <h1 className='text-4xl font-black text-white md:text-5xl'>{movie.title}</h1>
        <p className='text-sm text-zinc-300 md:text-base'>
          {movie.year} • {movie.durationMin} min • {movie.genres.map((g) => g.genre.name).join(' • ')}
        </p>
        <p className='max-w-2xl leading-relaxed text-zinc-200'>{movie.description}</p>
        <div className='flex gap-3'>
          <Link href={`/movies/${movie.id}/watch`} className='rounded-md bg-red-600 px-5 py-2.5 text-sm font-semibold hover:bg-red-500'>
            Reproducir
          </Link>
          <Link href='/' className='rounded-md bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-700'>
            Volver
          </Link>
        </div>
      </div>
    </section>
  );
}
