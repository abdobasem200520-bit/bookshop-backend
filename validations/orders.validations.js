const { body } = require("express-validator");

const createOrderValidation = [
  body("items").isArray({ min: 1 }).withMessage("Your cart is empty"),
  body("items.*.product").isMongoId().withMessage("One of the books in your cart is not valid"),
  body("items.*.quantity").isInt({ min: 1, max: 99 }).withMessage("Quantity must be between 1 and 99"),
  body("shipping.fullName").trim().isLength({ min: 3, max: 60 }).withMessage("Full name must be between 3 and 60 characters"),
  body("shipping.phone")
    .trim()
    .matches(/^[0-9+\-\s]{7,20}$/)
    .withMessage("Please provide a valid phone number"),
  body("shipping.address").trim().isLength({ min: 10, max: 300 }).withMessage("Address must be between 10 and 300 characters"),
  body("shipping.notes").optional({ values: "falsy" }).trim().isLength({ max: 300 }).withMessage("Notes must be at most 300 characters"),
];

const updateOrderStatusValidation = [
  body("status").isIn(["placed", "shipped", "delivered", "cancelled"]).withMessage("Status is not supported"),
];

module.exports = { createOrderValidation, updateOrderStatusValidation };
