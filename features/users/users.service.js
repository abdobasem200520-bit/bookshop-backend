const User = require("./users.model");
const AppError = require("../../utils/AppError");

const ROLES = ["user", "admin"];
const SORTS = ["-createdAt", "createdAt", "name", "-name", "email", "-email"];

// search text goes into a regex, so every regex character is escaped first
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInt = (value, fallback, max) => {
  const number = parseInt(value, 10);
  if (Number.isNaN(number) || number < 1) return fallback;
  return max ? Math.min(number, max) : number;
};

class UsersService {
  static async getAllUsers(queryString = {}) {
    const filter = {};

    if (ROLES.includes(queryString.role)) filter.role = queryString.role;

    if (queryString.search) {
      const pattern = new RegExp(escapeRegex(queryString.search), "i");
      filter.$or = [{ name: pattern }, { email: pattern }];
    }

    const page = toPositiveInt(queryString.page, 1);
    const limit = toPositiveInt(queryString.limit, 10, 100);
    const sort = SORTS.includes(queryString.sort) ? queryString.sort : "-createdAt";

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    return { page, limit, count: users.length, total, data: users };
  }

  static async getUsersStatistics() {
    const stats = await User.aggregate([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 },
          confirmed: { $sum: { $cond: ["$isConfirmed", 1, 0] } },
        },
      },
      { $sort: { count: -1 } },
    ]);
    return stats;
  }

  static async getOneUser(id) {
    const user = await User.findById(id);
    if (!user) throw new AppError("User not found", 404);
    return user;
  }

  static async updateUserRole(id, role, currentUserId) {
    if (!ROLES.includes(role)) throw new AppError("Role is not supported", 400);

    const user = await User.findById(id);
    if (!user) throw new AppError("User not found", 404);
    if (user.role === role) return user;

    if (role === "user") {
      if (String(user._id) === String(currentUserId)) {
        throw new AppError("You cannot remove your own admin role", 400);
      }
      const admins = await User.countDocuments({ role: "admin" });
      if (admins <= 1) throw new AppError("The last admin cannot be demoted", 400);
    }

    user.role = role;
    await user.save();
    return user;
  }

  static async deleteUser(id, currentUserId) {
    const user = await User.findById(id);
    if (!user) throw new AppError("User not found", 404);

    if (String(user._id) === String(currentUserId)) {
      throw new AppError("You cannot delete the account you are signed in with", 400);
    }

    if (user.role === "admin") {
      const admins = await User.countDocuments({ role: "admin" });
      if (admins <= 1) throw new AppError("The last admin cannot be deleted", 400);
    }

    await user.deleteOne();
    return user;
  }
}

module.exports = UsersService;
