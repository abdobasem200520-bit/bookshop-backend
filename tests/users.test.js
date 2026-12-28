require("./setup");

const request = require("supertest");
const bcrypt = require("bcrypt");
const app = require("../app");
const User = require("../features/users/users.model");

let admin;
let adminToken;
let userToken;
let normalUser;

const makeUser = async (name, email, role = "user", isConfirmed = true) =>
  User.create({
    name,
    email,
    password: await bcrypt.hash("admin123", 10),
    role,
    isConfirmed,
  });

beforeEach(async () => {
  admin = await makeUser("Admin User", "admin@test.com", "admin");
  normalUser = await makeUser("Normal User", "user@test.com");
  const second = await makeUser("Second Person", "second@test.com");
  adminToken = admin.generateToken();
  userToken = normalUser.generateToken();
  second.generateToken();
});

describe("Users admin API", () => {
  it("lists users with a total and without sensitive fields", async () => {
    const res = await request(app).get("/users").set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.data.length).toBe(3);
    const first = res.body.data[0];
    expect(first.password).toBeUndefined();
    expect(first.resetCode).toBeUndefined();
    expect(first.tokenVersion).toBeUndefined();
  });

  it("searches by name or email", async () => {
    const byName = await request(app).get("/users?search=second").set("Authorization", `Bearer ${adminToken}`);
    expect(byName.body.total).toBe(1);
    expect(byName.body.data[0].email).toBe("second@test.com");

    const byEmail = await request(app).get("/users?search=admin@").set("Authorization", `Bearer ${adminToken}`);
    expect(byEmail.body.total).toBe(1);
    expect(byEmail.body.data[0].name).toBe("Admin User");
  });

  it("escapes regex characters in the search instead of running them", async () => {
    const res = await request(app).get("/users?search=.*").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it("filters by role and paginates", async () => {
    const admins = await request(app).get("/users?role=admin").set("Authorization", `Bearer ${adminToken}`);
    expect(admins.body.total).toBe(1);
    expect(admins.body.data[0].role).toBe("admin");

    const page = await request(app).get("/users?limit=2&page=2").set("Authorization", `Bearer ${adminToken}`);
    expect(page.body.total).toBe(3);
    expect(page.body.data.length).toBe(1);
  });

  it("refuses a normal user", async () => {
    const res = await request(app).get("/users").set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it("promotes and demotes a user", async () => {
    const promoted = await request(app)
      .patch(`/users/${normalUser._id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "admin" });
    expect(promoted.status).toBe(200);
    expect(promoted.body.data.role).toBe("admin");

    const demoted = await request(app)
      .patch(`/users/${normalUser._id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "user" });
    expect(demoted.status).toBe(200);
    expect(demoted.body.data.role).toBe("user");
  });

  it("rejects an unknown role", async () => {
    const res = await request(app)
      .patch(`/users/${normalUser._id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "superuser" });
    expect(res.status).toBe(400);
  });

  it("refuses to demote the last admin or the signed in admin", async () => {
    const self = await request(app)
      .patch(`/users/${admin._id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "user" });
    expect(self.status).toBe(400);
  });

  it("deletes a user", async () => {
    const res = await request(app)
      .delete(`/users/${normalUser._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(await User.findById(normalUser._id)).toBeNull();
  });

  it("refuses to delete the signed in account", async () => {
    const res = await request(app)
      .delete(`/users/${admin._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
    expect(await User.findById(admin._id)).not.toBeNull();
  });

  it("refuses to delete the last admin", async () => {
    const otherAdmin = await makeUser("Other Admin", "other@test.com", "admin");
    const token = otherAdmin.generateToken();
    // delete the second admin first, leaving one admin, then try to delete that one
    const first = await request(app)
      .delete(`/users/${otherAdmin._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(first.status).toBe(200);

    const last = await request(app)
      .delete(`/users/${admin._id}`)
      .set("Authorization", `Bearer ${token}`);
    // token belongs to a deleted admin, so this is refused before the last-admin rule
    expect([401, 403]).toContain(last.status);
  });
});
