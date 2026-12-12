import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.empai.app",
  appName: "EMP AI",
  webDir: "mobile-shell",
  android: {
    allowMixedContent: false,
  },
};

export default config;
