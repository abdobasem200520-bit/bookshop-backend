/**
 * Seed script for the Bookshop API.
 *
 * Creates one demo admin account and a handful of clearly-labelled sample
 * products so a fresh database is not empty. Nothing here is real inventory.
 *
 * Usage:
 *   MONGO_URI="mongodb+srv://..." npm run seed
 *   MONGO_URI="..." SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=secret npm run seed
 *
 * Safe to run more than once: products are matched by name and skipped when
 * they already exist, and the admin account is only created when that email
 * is not taken. Nothing is ever deleted.
 */
require("dotenv").config();

const bcrypt = require("bcrypt");
const connectDB = require("./config/connectDB");
const Product = require("./features/products/products.model");
const User = require("./features/users/users.model");
const mongoose = require("mongoose");

const sampleProducts = [
  {
    name: "[Sample] Wireless Headphones",
    description: "Demo product created by seed.js. Over-ear wireless headphones with a 30-hour battery.",
    price: 1499,
    category: "electronics",
    image: { url: "https://picsum.photos/seed/bookshop-headphones/600/600", public_id: "sample-headphones" },
  },
  {
    name: "[Sample] Mechanical Keyboard",
    description: "Demo product created by seed.js. Compact 75% mechanical keyboard with brown switches.",
    price: 1850,
    category: "electronics",
    image: { url: "https://picsum.photos/seed/bookshop-keyboard/600/600", public_id: "sample-keyboard" },
  },
  {
    name: "[Sample] Cotton Oversized T-Shirt",
    description: "Demo product created by seed.js. Heavyweight cotton tee, relaxed fit, unisex.",
    price: 350,
    category: "clothes",
    image: { url: "https://picsum.photos/seed/bookshop-tshirt/600/600", public_id: "sample-tshirt" },
  },
  {
    name: "[Sample] Denim Jacket",
    description: "Demo product created by seed.js. Mid-wash denim jacket with a straight cut.",
    price: 950,
    category: "clothes",
    image: { url: "https://picsum.photos/seed/bookshop-jacket/600/600", public_id: "sample-jacket" },
  },
  {
    name: "[Sample] Clean Code (Paperback)",
    description: "Demo product created by seed.js. Placeholder listing for a programming book.",
    price: 420,
    category: "books",
    image: { url: "https://picsum.photos/seed/bookshop-book/600/600", public_id: "sample-book" },
  },
  {
    name: "[Sample] Yoga Mat",
    description: "Demo product created by seed.js. Non-slip 6mm mat with a carry strap.",
    price: 275,
    category: "sports",
    image: { url: "https://picsum.photos/seed/bookshop-yogamat/600/600", public_id: "sample-yogamat" },
  },
  {
    name: "[Sample] Ceramic Mug Set",
    description: "Demo product created by seed.js. Set of two 350ml stoneware mugs.",
    price: 180,
    category: "home",
    image: { url: "https://picsum.photos/seed/bookshop-mugs/600/600", public_id: "sample-mugs" },
  },
  {
    name: "[Sample] Wooden Puzzle",
    description: "Demo product created by seed.js. 200-piece wooden jigsaw for kids.",
    price: 220,
    category: "toys",
    image: { url: "https://picsum.photos/seed/bookshop-puzzle/600/600", public_id: "sample-puzzle" },
  },
];

const adminEmail = process.env.SEED_ADMIN_EMAIL;
const adminPassword = process.env.SEED_ADMIN_PASSWORD;

const seedAdmin = async () => {
  if (!adminEmail || !adminPassword) {
    console.log("Skipping the admin account: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create it.");
    return;
  }

  const existing = await User.findOne({ email: adminEmail.toLowerCase() });
  if (existing) {
    console.log(`Admin account already exists for ${adminEmail} (role: ${existing.role}).`);
    return;
  }

  await User.create({
    name: process.env.SEED_ADMIN_NAME || "Bookshop Admin",
    email: adminEmail.toLowerCase(),
    password: await bcrypt.hash(adminPassword, 10),
    role: "admin",
    isConfirmed: true,
  });
  console.log(`Created the admin account ${adminEmail}.`);
};

const seedProducts = async () => {
  let created = 0;
  let skipped = 0;

  for (const product of sampleProducts) {
    const existing = await Product.findOne({ name: product.name });
    if (existing) {
      skipped += 1;
      continue;
    }
    await Product.create(product);
    created += 1;
  }

  console.log(`Sample products: ${created} created, ${skipped} already there.`);
};

const run = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Put your connection string in .env or pass it on the command line.");
    process.exit(1);
  }

  await connectDB();
  try {
    await seedAdmin();
    await seedProducts();
    console.log("Seeding finished.");
  } finally {
    await mongoose.connection.close();
  }
};

run().catch(async (error) => {
  console.error(`Seeding failed: ${error.message}`);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
