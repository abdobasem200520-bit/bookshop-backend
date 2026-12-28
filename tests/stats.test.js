require("./setup");

const request = require("supertest");
const bcrypt = require("bcrypt");
const app = require("../app");
const Product = require("../features/products/products.model");
const User = require("../features/users/users.model");

let adminToken;
let userToken;

const product = (name, price, category) => ({
  name,
  description: "A description that is long enough for the schema.",
  price,
  category,
  image: { url: `https://example.com/${name}.png`, public_id: name },
});

beforeEach(async () => {
  const hash = await bcrypt.hash("admin123", 10);
  const admin = await User.create({
    name: "Admin User",
    email: "admin@test.com",
    password: hash,
    isConfirmed: true,
    role: "admin",
  });
  const user = await User.create({
    name: "Normal User",
    email: "user@test.com",
    password: hash,
    isConfirmed: false,
  });
  adminToken = admin.generateToken();
  userToken = user.generateToken();

  await Product.create([
    product("Novel One", 100, "novels"),
    product("Novel Two", 200, "novels"),
    product("Code Book", 300, "programming"),
  ]);
});

describe("Stats API", () => {
  it("refuses a request without a token", async () => {
    const res = await request(app).get("/stats/dashboard");
    expect(res.status).toBe(401);
  });

  it("refuses a normal user", async () => {
    const res = await request(app).get("/stats/dashboard").set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it("returns totals, the category split and the newest rows", async () => {
    const res = await request(app).get("/stats/dashboard").set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const { products, users } = res.body.data;

    expect(products.total).toBe(3);
    expect(products.categoriesInUse).toBe(2);
    expect(products.avgPrice).toBe(200);
    expect(products.minPrice).toBe(100);
    expect(products.maxPrice).toBe(300);
    expect(products.categories).toEqual([
      { category: "novels", count: 2, avgPrice: 150, minPrice: 100, maxPrice: 200 },
      { category: "programming", count: 1, avgPrice: 300, minPrice: 300, maxPrice: 300 },
    ]);
    expect(products.latest.length).toBe(3);
    expect(products.latest[0]).toHaveProperty("image.url");

    expect(users.total).toBe(2);
    expect(users.admins).toBe(1);
    expect(users.regular).toBe(1);
    expect(users.confirmed).toBe(1);
    expect(users.unconfirmed).toBe(1);
    expect(users.latest.length).toBe(2);
    expect(users.latest[0]).not.toHaveProperty("password");
  });

  it("leaves soft deleted products out of the numbers", async () => {
    await Product.findOneAndUpdate({ name: "Code Book" }, { isDeleted: true });

    const res = await request(app).get("/stats/dashboard").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.products.total).toBe(2);
    expect(res.body.data.products.categoriesInUse).toBe(1);
  });
});
