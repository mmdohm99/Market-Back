// Smoke check: loads every module and the full Express app without connecting
// to MongoDB, then lists the mounted routes. Run with: npm run check
process.env.MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/check";
process.env.JWT_SECRET = process.env.JWT_SECRET || "check-only-secret-check-only-secret-123";

const app = require("../app");

const routes = [];
function walk(stack, prefix) {
  for (const layer of stack) {
    if (layer.route) {
      const methods = Object.keys(layer.route.methods).map((m) => m.toUpperCase()).join(",");
      routes.push(`${methods.padEnd(7)} ${prefix}${layer.route.path}`);
    } else if (layer.handle?.stack) {
      const match = layer.regexp?.source
        .replace("^\\", "")
        .replace("\\/?(?=\\/|$)", "")
        .replace(/\\\//g, "/")
        .replace("(?:/([^/]+?))", "/:id");
      walk(layer.handle.stack, prefix + (match && match !== "^" ? match.replace(/^\^/, "") : ""));
    }
  }
}
walk(app._router.stack, "");
console.log(routes.join("\n"));
console.log(`\nOK: ${routes.length} routes loaded`);
process.exit(0);
