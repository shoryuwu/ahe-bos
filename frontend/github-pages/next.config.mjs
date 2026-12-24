const basePath = process.env.PAGES_BASE_PATH ?? "/ahe-bos";

export default {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};
