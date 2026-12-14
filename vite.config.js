import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// base "./" makes the build path-relative, so it works at
// https://<username>.github.io/<repo>/ regardless of the repo name.
export default defineConfig({ plugins: [react()], base: "./" });
