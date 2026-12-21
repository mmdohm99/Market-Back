/**
 * Runs one API worker per CPU core (npm run start:cluster).
 * Use on servers with 2+ cores to multiply throughput; a crashed worker is
 * replaced automatically. On single-core hosts, use `npm start` instead.
 */
const cluster = require("node:cluster");
const os = require("node:os");

const workers = Number(process.env.WEB_CONCURRENCY) || os.availableParallelism();

if (cluster.isPrimary) {
  console.log(`Primary ${process.pid} starting ${workers} workers`);
  for (let i = 0; i < workers; i += 1) cluster.fork();

  cluster.on("exit", (worker, code, signal) => {
    if (signal !== "SIGTERM" && signal !== "SIGINT") {
      console.warn(`Worker ${worker.process.pid} died (${signal || code}); starting a new one`);
      cluster.fork();
    }
  });
} else {
  require("./server");
}
