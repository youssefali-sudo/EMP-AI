import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.empai.app",
  appName: "EMP AI",
  webDir: "mobile-shell",
  // The Android app loads the same deployed EMP AI web experience and account session.
  server: {
    url: "https://emp-ai-eight.vercel.app",
    cleartext: false,
    allowNavigation: ["emp-ai-eight.vercel.app"],
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
