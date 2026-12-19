import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Amplify gives every deployment AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY.
// Vite does not expose them to browser code by default, so embed them at build time.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    define: {
      __BACKEND_URL__: JSON.stringify(env.AMPLIFY_BACKEND_URL || env.VITE_AMPLIFY_BACKEND_URL || ""),
      __BACKEND_KEY__: JSON.stringify(env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY || ""),
    },
  };
});
