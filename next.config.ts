import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
  // Add markdown plugins here, as desired
});

const nextConfig: NextConfig = {
  env: {
    APP_ENV: process.env.APP_ENV || "development",
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
  compiler: {
    // 生产环境只移除 console.log，保留 console.error 和 console.warn 用于调试
    removeConsole:
      process.env.NODE_ENV === "production"
        ? {
            exclude: ["error", "warn"],
          }
        : false,
  },
  reactStrictMode: true,
  devIndicators: false,
  productionBrowserSourceMaps: false, // 生产环境关闭 source maps 提升性能

  // 性能优化配置
  experimental: {
    optimizeCss: true,
    // 仅在生产环境启用包优化，开发环境禁用以避免 HMR 问题
    ...(process.env.NODE_ENV === "production" && {
      optimizePackageImports: [
        "lucide-react",
        "@radix-ui/react-icons",
        "react-icons",
        "framer-motion",
      ],
    }),
  },

  // Next.js 16: Turbopack 现在是默认打包器
  // 如果需要使用 webpack，可以设置 webpack: true，但不推荐

  // 图片优化配置
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "oss.api-service.net.cn",
      },
      {
        // 商品图（占位图库图，上线前替换为自有 CDN）
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // 压缩配置
  compress: true,

  // 静态文件优化
  trailingSlash: false,

  // 页面扩展
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],

  // 头部配置 - SEO和安全优化
  async headers() {
    const isDev = process.env.NODE_ENV === "development";

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
        ],
      },
      {
        source: "/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: isDev
              ? "no-store, must-revalidate"
              : "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // 开发环境的 chunk 文件名不带 hash（如 app/[lang]/page.js），
        // 一旦被 immutable 长缓存，改完代码浏览器仍执行旧 chunk，
        // 会出现 "Element type is invalid. Received a promise that resolves to: undefined"。
        // 所以只在生产环境启用强缓存。
        source: "/_next/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: isDev
              ? "no-store, must-revalidate"
              : "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/favicon.ico",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },
      {
        source: "/manifest.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400",
          },
        ],
      },
    ];
  },

  async redirects() {
    return [
      { source: "/home", destination: "/en", permanent: true },
      { source: "/login", destination: "/en/signin", permanent: true },
    ];
  },

  // 重写配置：已移除 sitemap 重写
  // App Router 的 app/sitemap.ts 已原生提供 /sitemap.xml
  // 原 rewrite 指向不存在的 /api/sitemap，会导致 404，影响 Bing 等抓取
  async rewrites() {
    return [];
  },
};

export default withMDX(nextConfig);
