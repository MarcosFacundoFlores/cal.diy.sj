/** @type {import('next').NextConfig} */
require("dotenv").config({ path: "../../.env" });

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@calcom/lib"],
  allowedDevOrigins: ["unequipped-vito-balmily.ngrok-free.dev"],
};

module.exports = nextConfig;
