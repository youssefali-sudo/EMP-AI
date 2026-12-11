import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.empai.app",
  appName: "EMP AI",
  webDir: "mobile-shell",
  server: {
    url: "https://emp-ai-eight.vercel.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
