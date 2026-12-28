const { body } = require("express-validator");

const createProductValidation = [
  body("name").trim().isLength({ min: 3, max: 60 }).withMessage("Name must be between 3 and 60 characters"),
  body("description").trim().isLength({ min: 10 }).withMessage("Description must be at least 10 characters"),
  body("price").isFloat({ gt: 0 }).withMessage("Price must be a positive number"),
  body("category")
    .isIn(["novels", "fantasy", "self-development", "programming", "books", "electronics", "clothes", "sports", "home", "toys"])
    .withMessage("Category is not supported"),
];

const updateProductValidation = [
  body("name").optional().trim().isLength({ min: 3, max: 60 }).withMessage("Name must be between 3 and 60 characters"),
  body("description").optional().trim().isLength({ min: 10 }).withMessage("Description must be at least 10 characters"),
  body("price").optional().isFloat({ gt: 0 }).withMessage("Price must be a positive number"),
  body("category")
    .optional()
    .isIn(["novels", "fantasy", "self-development", "programming", "books", "electronics", "clothes", "sports", "home", "toys"])
    .withMessage("Category is not supported"),
];

module.exports = { createProductValidation, updateProductValidation };
