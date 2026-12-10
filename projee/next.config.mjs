/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
   images:{
    remotePatterns:[
      {
        protocol:"https",
        hostname:"cdn.dummyjson.com",
        pathname:"/**",
      },
    ],
   },
};

export default nextConfig;
