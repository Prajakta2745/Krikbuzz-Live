export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/$/, "");

export const WS_BASE_URL = (() => {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL.replace(/\/$/, "");
  }
  return API_BASE_URL.replace(/^http/, "ws") + "/ws";
})();

export const DEFAULT_MATCH_ID = process.env.NEXT_PUBLIC_DEFAULT_MATCH_ID || "demo";
