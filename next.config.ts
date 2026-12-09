import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Order-proof screenshots (≤ 5 MB) are uploaded through a server action.
    serverActions: { bodySizeLimit: "6mb" },
  },
  serverExternalPackages: ["nodemailer"],
};

export default nextConfig;
