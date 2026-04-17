import { reactRouter } from "@react-router/dev/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { defineConfig } from "vite";
import whisperPlugin from "./plugins/vite-plugin-whisper";

export default defineConfig({
  plugins: [whisperPlugin(), reactRouter(), vanillaExtractPlugin()],
  resolve: {
    tsconfigPaths: true,
  },
});
