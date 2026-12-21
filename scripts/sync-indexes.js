// Builds/updates all MongoDB indexes. Run once after deploying: npm run sync-indexes
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { connectDatabase } = require("../config/db");

async function main() {
  await connectDatabase();
  const modelsDir = path.join(__dirname, "..", "models");
  for (const file of fs.readdirSync(modelsDir)) {
    if (file.endsWith(".js")) require(path.join(modelsDir, file));
  }

  for (const name of mongoose.modelNames()) {
    try {
      await mongoose.model(name).syncIndexes();
      console.log(`✔ ${name}`);
    } catch (error) {
      console.error(`✖ ${name}: ${error.message}`);
    }
  }
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
