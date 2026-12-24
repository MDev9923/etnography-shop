const comingSoon = process.env.COMING_SOON !== 'false'

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { NEXT_PUBLIC_COMING_SOON: String(comingSoon) },
  images: {
    domains: ['localhost'],
    unoptimized: true,
  },
}

module.exports = nextConfig
