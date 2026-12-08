import { resolve } from "node:path";
import { saveButtonDefaults } from "./save-button-defaults";
import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "127.0.0.1", port: 7457, strictPort: true },
  plugins: [{
    name: "save-lab-defaults",
    configureServer(server) {
      const root = resolve(server.config.root, "../..");
      server.middlewares.use("/api/button-defaults", async (req, res, next) => {
        try {
          res.statusCode = await saveButtonDefaults(req, root);
          res.end();
        } catch (error) {
          next(error);
        }
      });
    },
  }],
});
