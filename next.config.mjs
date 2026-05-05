/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    /** Buffer completo del POST (subida R2). Peliculas >1GB necesitan varios GB de margen. */
    middlewareClientMaxBodySize: 3 * 1024 * 1024 * 1024,
    serverActions: {
      bodySizeLimit: '3gb'
    }
  }
};

export default nextConfig;


