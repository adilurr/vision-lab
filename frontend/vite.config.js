import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Minimal Vite config enabling React JSX transform.
export default defineConfig({
  plugins: [react()],
});
