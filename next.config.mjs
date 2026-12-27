const server = process.env.NEXT_PUBLIC_INTAKE === "next";

const guards = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export default {
  ...(server
    ? {
        async headers() {
          return [
            {
              source: "/:path*",
              headers: Object.entries(guards).map(([key, value]) => ({
                key,
                value,
              })),
            },
            {
              source: "/api/:path*",
              headers: [
                { key: "Cache-Control", value: "private, no-store" },
                { key: "X-Robots-Tag", value: "noindex, nofollow" },
              ],
            },
          ];
        },
      }
    : { output: "export" }),
  poweredByHeader: false,
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};
