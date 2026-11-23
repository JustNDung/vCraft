import type { NextConfig } from "next";
const config: NextConfig = { devIndicators:false, distDir:process.env.VCRAFT_TEST_BUILD==='1'?'.next-test':'.next', serverExternalPackages: ["@prisma/client"], async headers() { return [{source:"/:path*",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"X-Frame-Options",value:"DENY"}]}]; }};
export default config;
