import { MovieCard } from '@/components/MovieCard';

type CarouselMovie = {
  id: string;
  title: string;
  posterUrl: string;
  year: number;
  durationMin: number;
  genres: { genre: { id: string; name: string } }[];
};

type MovieCarouselProps = {
  title: string;
  movies: CarouselMovie[];
};

export function MovieCarousel({ title, movies }: MovieCarouselProps) {
  if (!movies.length) return null;

  return (
    <section className='mb-10'>
      <h2 className='mb-4 text-xl font-bold text-zinc-100 md:text-2xl'>{title}</h2>
      <div className='carousel-track flex gap-4 overflow-x-auto pb-3'>
        {movies.map((movie) => (
          <div key={movie.id} className='w-[180px] flex-none md:w-[220px]'>
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  );
}
