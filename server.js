require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const authRouter = require("./routes/auth/auth-routes");
const adminProductsRouter = require("./routes/admin/products-routes");
const adminOrderRouter = require("./routes/admin/order-routes");
const adminBannerRouter = require("./routes/admin/banner-routes");
const adminCategoryRouter = require("./routes/admin/category-routes");
const adminBrandRouter = require("./routes/admin/brand-routes");
const adminThemeRouter = require("./routes/admin/theme-routes");
const adminAnnouncementRouter = require("./routes/admin/announcement-routes");
const adminSocialLinkRouter = require("./routes/admin/social-link-routes");

const shopProductsRouter = require("./routes/shop/products-routes");
const shopCartRouter = require("./routes/shop/cart-routes");
const shopAddressRouter = require("./routes/shop/address-routes");
const shopOrderRouter = require("./routes/shop/order-routes");
const shopSearchRouter = require("./routes/shop/search-routes");
const shopReviewRouter = require("./routes/shop/review-routes");

const commonFeatureRouter = require("./routes/common/feature-routes");
const commonThemeRouter = require("./routes/common/theme-routes");
const commonAnnouncementRouter = require("./routes/common/announcement-routes");
const commonSocialLinkRouter = require("./routes/common/social-link-routes");
const SocialLink = require("./models/SocialLink");
const User = require("./models/User"); // adjust path to your User model
const bcrypt = require("bcryptjs");
//create a database connection -> u can also
//create a separate file for this and then import/use that file here

mongoose
  .connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("MongoDB connected");
    await seedAdminUser();
    await seedSocialLinks();
  })
  .catch((error) => console.log(error));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: true,
    methods: ["GET", "POST", "DELETE", "PUT", "OPTIONS", "PATCH"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Cache-Control",
      "Expires",
      "Pragma",
    ],
    credentials: true,
  }),
);

async function seedSocialLinks() {
  const count = await SocialLink.countDocuments();

  if (count === 0) {
    await SocialLink.insertMany([
      {
        platform: "instagram",
        label: "Instagram",
        url: "https://instagram.com",
        order: 0,
      },
      {
        platform: "whatsapp",
        label: "WhatsApp",
        url: "https://wa.me/",
        order: 1,
      },
      {
        platform: "tiktok",
        label: "TikTok",
        url: "https://tiktok.com",
        order: 2,
      },
    ]);
    console.log("Default social links seeded");
  }
}

async function seedAdminUser() {
  const adminExists = await User.findOne({ role: "admin" });

  if (!adminExists) {
    const hashedPassword = await bcrypt.hash("Admin@1234", 12);
    await User.create({
      userName: "admin",
      email: "admin@admin.com",
      password: hashedPassword,
      role: "admin",
    });
    console.log("Admin user created: admin@admin.com / Admin@1234");
  } else {
    console.log("Admin already exists, skipping seed");
  }
}
app.use(cookieParser());
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/admin/products", adminProductsRouter);
app.use("/api/admin/orders", adminOrderRouter);
app.use("/api/admin/banners", adminBannerRouter);
app.use("/api/admin/categories", adminCategoryRouter);
app.use("/api/admin/brands", adminBrandRouter);
app.use("/api/admin/theme", adminThemeRouter);
app.use("/api/admin/announcement", adminAnnouncementRouter);
app.use("/api/admin/social-links", adminSocialLinkRouter);

app.use("/api/shop/products", shopProductsRouter);
app.use("/api/shop/cart", shopCartRouter);
app.use("/api/shop/address", shopAddressRouter);
app.use("/api/shop/order", shopOrderRouter);
app.use("/api/shop/search", shopSearchRouter);
app.use("/api/shop/review", shopReviewRouter);

app.use("/api/common/feature", commonFeatureRouter);
app.use("/api/common/theme", commonThemeRouter);
app.use("/api/common/announcement", commonAnnouncementRouter);
app.use("/api/common/social-links", commonSocialLinkRouter);
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Server is now running on port ${PORT}`);

  if (process.env.RENDER_EXTERNAL_URL) {
    setInterval(
      () => {
        fetch(`${process.env.RENDER_EXTERNAL_URL}/api/health`)
          .then(() => console.log("Keep-alive ping sent"))
          .catch((err) => console.error("Keep-alive failed:", err));
      },
      10 * 60 * 1000,
    );
  }
});
