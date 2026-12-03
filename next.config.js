/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: false,
  logging: {
    incomingRequests: false, // or { ignore: [/\/api\/emails/, /\/api\/ai-decisions/] }
    serverFunctions: false,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "9mb",
    },
    webpackBuildWorker: false,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async headers() {
    return [{
      source: "/:locale(en|ru|ua|de|pl)?/:formPath(job|job-questions)/:slug",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }]
  },
}

module.exports = nextConfig
