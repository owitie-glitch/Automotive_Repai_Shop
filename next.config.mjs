export default {
  ...(process.env.NEXT_PUBLIC_INTAKE === "next" ? {} : { output: "export" }),
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};
