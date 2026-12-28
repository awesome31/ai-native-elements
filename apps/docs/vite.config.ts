import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const lib = (path: string) => fileURLToPath(new URL(`../../packages/react/src/${path}`, import.meta.url));

// The docs import the library *source*, so edits show up instantly with HMR.
export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: {
    alias: [
      { find: "@ai-native-elements/react/styles.css", replacement: lib("styles.css") },
      { find: /^@ai-native-elements\/react$/, replacement: lib("index.ts") },
    ],
  },
});
