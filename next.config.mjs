const isPages = process.env.PAGES === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // GitHub Pages build: fully static export served from /Mendgg (no server → no /api/export)
  ...(isPages ? { output: "export", basePath: "/Mendgg", images: { unoptimized: true }, trailingSlash: true } : {}),
  webpack: (config) => {
    // Konva's node build optionally requires `canvas`; we only render in the browser.
    config.resolve.alias.canvas = false;
    config.externals = [...(config.externals || []), { canvas: "canvas" }];
    return config;
  },
};
export default nextConfig;
