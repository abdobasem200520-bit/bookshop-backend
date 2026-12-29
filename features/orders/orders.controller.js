const OrdersService = require("./orders.service");

exports.createOrder = async (req, res) => {
  const order = await OrdersService.createOrder(req.user._id, req.body);
  res.status(201).json({ success: true, message: "Order placed", data: order });
};

exports.listMyOrders = async (req, res) => {
  const orders = await OrdersService.listMyOrders(req.user._id);
  res.status(200).json({ success: true, count: orders.length, data: orders });
};

exports.getOrder = async (req, res) => {
  const order = await OrdersService.getOrder(req.user, req.params.id);
  res.status(200).json({ success: true, data: order });
};

exports.listOrders = async (req, res) => {
  const result = await OrdersService.listOrders(req.query);
  res.status(200).json({ success: true, ...result });
};

exports.updateStatus = async (req, res) => {
  const order = await OrdersService.updateStatus(req.params.id, req.body.status);
  res.status(200).json({ success: true, message: "Order status updated", data: order });
};
