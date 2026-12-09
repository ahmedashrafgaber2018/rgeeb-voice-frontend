export const env = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL || "https://voice-api.rgeeb.com").replace(/\/+$/, ""),
  appUrl: (process.env.NEXT_PUBLIC_APP_URL || "https://voice.rgeeb.com").replace(/\/+$/, ""),
  hubUrl: (process.env.NEXT_PUBLIC_HUB_URL || "https://hub.rgeeb.com").replace(/\/+$/, ""),
} as const;
