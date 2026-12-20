const comingSoon = process.env.COMING_SOON !== 'false'

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { NEXT_PUBLIC_COMING_SOON: String(comingSoon) },
  async redirects() {
    if (!comingSoon) return []
    return ['about', 'catalog', 'checkout', 'contact', 'product'].map(path => ({
      source: `/${path}/:rest*`,
      destination: '/',
      permanent: false,
    }))
  },
  images: {
    domains: ['localhost'],
    unoptimized: true,
  },
}

module.exports = nextConfig
