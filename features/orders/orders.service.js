const Order = require("./orders.model");
const Product = require("../products/products.model");
const AppError = require("../../utils/AppError");

// products store the image either as a Cloudinary object or as a plain URL string
const imageOf = (product) => {
  const image = product.image;
  if (!image) return "";
  return typeof image === "string" ? image : image.url || "";
};

class OrdersService {
  // prices and names always come from the database, never from the request body
  static async createOrder(userId, { items, shipping }) {
    const ids = [...new Set(items.map((line) => String(line.product)))];
    const products = await Product.find({ _id: { $in: ids }, isDeleted: { $ne: true } }).setOptions({
      skipDeletedFilter: true,
    });
    const byId = new Map(products.map((product) => [String(product._id), product]));

    const lines = items.map((line) => {
      const product = byId.get(String(line.product));
      if (!product) throw new AppError("One of the books in your cart is no longer available", 400);
      return {
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: Number(line.quantity) || 1,
        image: imageOf(product),
      };
    });

    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

    return Order.create({ user: userId, items: lines, total, shipping });
  }

  static async listMyOrders(userId) {
    return Order.find({ user: userId }).sort("-createdAt");
  }

  static async getOrder(user, id) {
    const order = await Order.findById(id);
    if (!order) throw new AppError("This order does not exist", 404);
    const ownsIt = String(order.user) === String(user._id);
    if (!ownsIt && user.role !== "admin") throw new AppError("You do not have permission to view this order", 403);
    return order;
  }

  static async listOrders({ page = 1, limit = 20 }) {
    const safeLimit = Math.min(Number(limit) || 20, 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const total = await Order.countDocuments();
    const orders = await Order.find()
      .sort("-createdAt")
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit);
    return { total, page: safePage, limit: safeLimit, count: orders.length, data: orders };
  }

  static async updateStatus(id, status) {
    const order = await Order.findByIdAndUpdate(id, { status }, { new: true, runValidators: true });
    if (!order) throw new AppError("This order does not exist", 404);
    return order;
  }
}

module.exports = OrdersService;
