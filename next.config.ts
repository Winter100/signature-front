import type { NextConfig } from "next";

const apiBaseUrl: string = (
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  process.env.SIGN_API_BASE_URL?.trim() ||
  "http://localhost:8080"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  ...(process.env.NEXT_BUILD_STANDALONE === "true" ? { output: "standalone" } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [
    { source: "/mypage/admin/creators", destination: "/mypage/admin/users?role=CREATOR", permanent: false },
    { source: "/mypage/admin/creators/:id", destination: "/mypage/admin/users/:id?role=CREATOR", permanent: false },
  ],
  rewrites: async () => [
    "/api/v1/auth/register",
    "/api/v1/auth/login",
    "/api/v1/auth/refresh",
    "/api/v1/auth/refresh/logout",
    "/api/v1/member/profile",
    "/api/v1/member/simple",
    "/api/v1/member/summary",
    "/api/v1/member/profile-images/:key",
    "/api/v1/member/platform-images/:key",
    "/api/v1/member/allow/creators",
    "/api/v1/member/allow/creators/page",
    "/api/v1/member/allow/creators/:creatorId(\\d+)",
    "/api/v1/member/creator",
    "/api/v1/member/creator/:applicationId(\\d+)/acknowledgement",
    "/api/v1/member/creator/:applicationId(\\d+)/cancel",
    "/api/v1/member/creator/sign",
    "/api/v1/member/creator/platforms",
    "/api/v1/member/creator/platforms/me",
    "/api/v1/member/creator-settings/photo-card",
    "/api/v1/member/creators/photo-cards/:key",
    "/api/v1/me/signatures",
    "/api/v1/me/signatures/:path*",
    "/api/v1/storage/uploads",
    "/api/v1/storage/uploads/:key/complete",
    "/api/v1/sign/request/fan",
    "/api/v1/sign/request",
    "/api/v1/sign/request/:creatorId(\\d+)",
    "/api/v1/sign/request/:creatorId(\\d+)/today",
    "/api/v1/sign/request/:requestId(\\d+)/gift",
    "/api/v1/sign/request/:requestId(\\d+)/reject",
    "/api/v1/sign/gift",
    "/api/v1/sign/:id(\\d+)",
    "/api/v1/sign/:id(\\d+)/image",
    "/api/v1/sign/gifts/sent",
    "/api/v1/sign/gifts/sent/:id(\\d+)",
    "/api/v1/sign/gifts/sent/:id(\\d+)/image",
    "/api/v1/admin/creator-applications",
    "/api/v1/admin/creator-applications/:id(\\d+)",
    "/api/v1/admin/creator-applications/:id(\\d+)/decision",
    "/api/v1/admin/creator-applications/unread-count",
    "/api/v1/admin/creator-applications/:id(\\d+)/viewed",
    "/api/v1/admin/creators",
    "/api/v1/admin/creators/:path*",
    "/api/v1/admin/users/:path*",
    "/api/v1/admin/platforms",
    "/api/v1/admin/platforms/:id(\\d+)",
    "/api/v1/admin/platforms/:id(\\d+)/image",
    "/api/v1/admin/platforms/order",
  ].map((source) => ({ source, destination: `${apiBaseUrl}${source}` })),
};

export default nextConfig;
