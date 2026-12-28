const Product = require("../products/products.model");
const User = require("../users/users.model");

const RECENT_LIMIT = 5;

class StatsService {
  // one round trip for the admin dashboard: totals, category split and the newest rows
  static async getDashboard() {
    const [categories, productTotals, latestProducts, roleTotals, latestUsers] = await Promise.all([
      Product.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            avgPrice: { $avg: "$price" },
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Product.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            avgPrice: { $avg: "$price" },
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" },
          },
        },
      ]),
      Product.find()
        .sort("-createdAt")
        .limit(RECENT_LIMIT)
        .select("name price category image.url createdAt")
        .lean(),
      User.aggregate([
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
            confirmed: { $sum: { $cond: ["$isConfirmed", 1, 0] } },
          },
        },
      ]),
      User.find()
        .sort("-createdAt")
        .limit(RECENT_LIMIT)
        .select("name email role isConfirmed createdAt")
        .lean(),
    ]);

    const totals = productTotals[0] || { total: 0 };
    const roleCount = (role) => roleTotals.find((row) => row._id === role)?.count || 0;
    const userTotal = roleTotals.reduce((sum, row) => sum + row.count, 0);
    const confirmedTotal = roleTotals.reduce((sum, row) => sum + row.confirmed, 0);

    return {
      products: {
        total: totals.total || 0,
        categoriesInUse: categories.length,
        avgPrice: totals.avgPrice || 0,
        minPrice: totals.minPrice || 0,
        maxPrice: totals.maxPrice || 0,
        categories: categories.map((row) => ({
          category: row._id,
          count: row.count,
          avgPrice: row.avgPrice,
          minPrice: row.minPrice,
          maxPrice: row.maxPrice,
        })),
        latest: latestProducts,
      },
      users: {
        total: userTotal,
        admins: roleCount("admin"),
        regular: roleCount("user"),
        confirmed: confirmedTotal,
        unconfirmed: userTotal - confirmedTotal,
        latest: latestUsers,
      },
    };
  }
}

module.exports = StatsService;
