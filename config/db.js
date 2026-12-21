const mongoose = require("mongoose");
const env = require("./env");

mongoose.set("strictQuery", true);

async function connectDatabase() {
  await mongoose.connect(env.mongoUri, {
    maxPoolSize: env.mongoPoolSize,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    // Indexes are built by `npm run sync-indexes` in production so app start stays fast.
    // Index builds are opt-in (npm run sync-indexes) so starting the app never alters a live database.
    autoIndex: process.env.MONGO_AUTO_INDEX === "true",
  });
  console.log("MongoDB connected");
}

module.exports = { connectDatabase };
