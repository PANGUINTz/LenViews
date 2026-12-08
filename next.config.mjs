/** @type {import('next').NextConfig} */
const nextConfig = {
  // The presentation engine binds DOM listeners once; StrictMode's double mount would bind them twice.
  reactStrictMode: false,
};
export default nextConfig;
