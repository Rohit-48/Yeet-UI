// Library build (the npm package), separate from the website build in vite.config.js.
//   dist-lib/index.js   plain JS:  import { yeet } from "yeet-ui"
//   dist-lib/react.js   React:     import { VendingSelect } from "yeet-ui/react"
//   dist-lib/yeet.css   styles:    import "yeet-ui/styles.css"
import { defineConfig } from "vite";
import { resolve } from "node:path";

const r = (p) => resolve(import.meta.dirname, p);
const external = [/^react($|\/)/, /^react-dom($|\/)/, /^gsap($|\/)/, /^pdfjs-dist($|\/)/];

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist-lib",
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: { entry: { index: r("src/lib.js"), react: r("src/react/index.js"), styles: r("src/lib-styles.js") }, formats: ["es"] },
    rollupOptions: {
      external,
      output: {
        assetFileNames: (a) => (a.names?.[0]?.endsWith(".css") ? "yeet.css" : "assets/[name]-[hash][extname]"),
      },
    },
  },
});
