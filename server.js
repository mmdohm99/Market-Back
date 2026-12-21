const mongoose = require("mongoose");
const env = require("./config/env");
const { connectDatabase } = require("./config/db");
const { runSeeds } = require("./seed");
const app = require("./app");

let server;

async function start() {
  await connectDatabase();
  await runSeeds();

  server = app.listen(env.port, () => {
    console.log(`Server running on port ${env.port} (pid ${process.pid})`);
  });

  // Long-lived connections behind a load balancer: keep sockets open a bit longer
  // than the proxy's idle timeout to avoid random 502s under load.
  server.keepAliveTimeout = 65 * 1000;
  server.headersTimeout = 66 * 1000;

  // Free Render instances sleep after 15 minutes idle; ping ourselves every 10.
  if (env.keepAliveUrl) {
    setInterval(() => {
      fetch(`${env.keepAliveUrl}/api/health`).catch(() => {});
    }, 10 * 60 * 1000).unref();
  }
}

// Finish in-flight requests before exiting (deploys, autoscaling, Ctrl+C).
async function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully`);
  const timer = setTimeout(() => process.exit(1), 10 * 1000).unref();
  try {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
    clearTimeout(timer);
    process.exit(0);
  } catch {
    process.exit(1);
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
