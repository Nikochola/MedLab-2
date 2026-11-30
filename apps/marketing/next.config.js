/** @type {import('next').NextConfig} */
const nextConfig = {
    // Lets a preview build live beside a running dev server (NEXT_DIST_DIR=.next-preview).
    distDir: process.env.NEXT_DIST_DIR || ".next",
    async redirects() {
        return [
            { source: "/institutions", destination: "/", permanent: true },
            { source: "/educators", destination: "/", permanent: true },
            { source: "/pricing", destination: "/students#pricing", permanent: true },
            { source: "/cases", destination: "/curriculum", permanent: true },
        ]
    },
    transpilePackages: ["@medlab/curriculum", "@medlab/ecg"],
    eslint: {
        ignoreDuringBuilds: true,
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            },
            {
                protocol: 'https',
                hostname: 'raw.githubusercontent.com',
            },
        ],
    },
}

module.exports = nextConfig
