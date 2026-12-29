
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
    plugins: [react()],
    base: "./",
    resolve: {
    alias: {
                "lucide-react": fileURLToPath(
                    new URL("./node_modules/lucide-react", import.meta.url)
                ),
            },
        },
    server: {
        host: "0.0.0.0",
        port: 3000,

        fs: {
            allow: [projectRoot],
        },

        proxy: {
            "/signin": {
                target: "http://localhost:6000",
                changeOrigin: true,
            },

            "/signup": {
                target: "http://localhost:6000",
                changeOrigin: true,
            },

            "/user": {
                target: "http://localhost:6000",
                changeOrigin: true,
            },
        },
    },
});
