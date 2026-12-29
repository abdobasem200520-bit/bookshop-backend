const router = require("express").Router();
const { createOrder, listMyOrders, getOrder, listOrders, updateStatus } = require("./orders.controller");
const { createOrderValidation, updateOrderStatusValidation } = require("../../validations/orders.validations");
const validate = require("../../middlewares/validate");
const auth = require("../../middlewares/authMiddleware");
const restrictTo = require("../../middlewares/restrictTo");

router.route("/").post(auth, validate(createOrderValidation), createOrder).get(auth, restrictTo("admin"), listOrders);

router.route("/my").get(auth, listMyOrders);

router.route("/:id").get(auth, getOrder);

router.route("/:id/status").patch(auth, restrictTo("admin"), validate(updateOrderStatusValidation), updateStatus);

module.exports = router;
