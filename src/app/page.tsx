import { prisma } from '@/lib/prisma';
import { requireActiveProfile, requireAuth } from '@/lib/auth';
import { HeroBanner } from '@/components/HeroBanner';
import { MovieCarousel } from '@/components/MovieCarousel';
import { Navbar } from '@/components/Navbar';
import { resolvePosterUrl } from '@/lib/poster-url';

type HomeProps = {
  searchParams: Promise<{ q?: string; genre?: string }>;
};

export default async function HomePage({ searchParams }: HomeProps) {
  const session = await requireAuth();
  const profile = await requireActiveProfile();
  const params = await searchParams;

  const q = params.q?.trim();
  const genre = params.genre?.trim();

  const movies = await prisma.movie.findMany({
    where: {
      isPublished: true,
      ...(q
        ? {
            title: {
              contains: q,
              mode: 'insensitive'
            }
          }
        : {}),
      ...(genre
        ? {
            genres: {
              some: {
                genre: {
                  slug: genre
                }
              }
            }
          }
        : {})
    },
    include: {
      genres: {
        include: {
          genre: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
  const moviesWithPoster = movies.map((movie) => ({
    ...movie,
    posterUrl: resolvePosterUrl(movie.posterUrl)
  }));

  const featuredMovie = moviesWithPoster[0] ?? null;

  const byGenre = (slug: string) =>
    moviesWithPoster.filter((movie) => movie.genres.some((genreRel) => genreRel.genre.slug === slug));

  const familyMovies = moviesWithPoster.filter((movie) =>
    movie.genres.some((genreRel) => ['familia', 'family', 'aventura', 'animacion'].includes(genreRel.genre.slug))
  );

  return (
    <div className='min-h-screen bg-zinc-950'>
      <Navbar
        role={session.role}
        userName={session.name}
        profileName={profile.name}
        profileAvatar={profile.avatar}
        defaultQuery={q ?? ''}
      />

      <main className='mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 md:px-8'>
        {featuredMovie && <HeroBanner movie={featuredMovie} />}

        {q || genre ? (
          <MovieCarousel title='Resultados de busqueda' movies={moviesWithPoster} />
        ) : (
          <>
            <MovieCarousel title='Destacadas' movies={moviesWithPoster.slice(0, 12)} />
            <MovieCarousel title='Recientes' movies={moviesWithPoster.slice(0, 14)} />
            <MovieCarousel title='Accion' movies={byGenre('accion')} />
            <MovieCarousel title='Drama' movies={byGenre('drama')} />
            <MovieCarousel title='Comedia' movies={byGenre('comedia')} />
            <MovieCarousel title='Para ver en familia' movies={familyMovies} />
          </>
        )}
      </main>
    </div>
  );
}

