/** @type {import('next').NextConfig} */

const nextConfig = {
    output: "export",
    basePath: "/buildmind",
    images: {
        unoptimized: true,
    },
};

export default nextConfig;
