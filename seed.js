const bcrypt = require("bcryptjs");
const env = require("./config/env");
const User = require("./models/User");
const SocialLink = require("./models/SocialLink");

// Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD (never a hardcoded password).
async function seedAdminUser() {
  if (await User.exists({ role: "admin" })) return;

  const { email, password, userName } = env.adminSeed;
  if (!email || !password) {
    console.warn("No admin user exists. Set ADMIN_EMAIL and ADMIN_PASSWORD to create one on start.");
    return;
  }
  if (password.length < 10) {
    console.warn("ADMIN_PASSWORD must be at least 10 characters; admin not created.");
    return;
  }

  await User.create({
    userName,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 12),
    role: "admin",
  });
  console.log(`Admin user created for ${email}`);
}

async function seedSocialLinks() {
  if ((await SocialLink.estimatedDocumentCount()) > 0) return;
  await SocialLink.insertMany([
    { platform: "instagram", label: "Instagram", url: "https://instagram.com", order: 0 },
    { platform: "whatsapp", label: "WhatsApp", url: "https://wa.me/", order: 1 },
    { platform: "tiktok", label: "TikTok", url: "https://tiktok.com", order: 2 },
  ]);
  console.log("Default social links seeded");
}

async function runSeeds() {
  await seedAdminUser();
  await seedSocialLinks();
}

module.exports = { runSeeds };
