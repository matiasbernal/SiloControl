import type { NextConfig } from "next";

// Dos destinos:
// - Vercel (y local): app completa con API y base de datos, en la raíz.
// - GitHub Pages (demo de respaldo): sitio estático en /SiloControl, sin API.
//   El workflow define STATIC_EXPORT=1 y PAGES_BASE_PATH=/SiloControl.
const isStatic = process.env.STATIC_EXPORT === "1";
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  ...(isStatic ? { output: "export" as const } : {}),
  basePath,
  // Para armar rutas de /public desde el cliente (en Pages viven bajo /SiloControl).
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
