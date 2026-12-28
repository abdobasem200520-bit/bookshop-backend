const router = require("express").Router();
const { signup, resendOtp, confirmEmail, login, forgetPassword, resetPassword } = require("./auth.controller");
const {
  signupValidation,
  confirmEmailValidation,
  loginValidation,
  forgetPasswordValidation,
  resetPasswordValidation,
} = require("../../validations/auth.validations");
const validate = require("../../middlewares/validate");

router.post("/signup", validate(signupValidation), signup);
router.post("/resend-otp", validate(forgetPasswordValidation), resendOtp);
router.post("/confirm-email", validate(confirmEmailValidation), confirmEmail);
router.post("/login", validate(loginValidation), login);
router.post("/forget-password", validate(forgetPasswordValidation), forgetPassword);
router.post("/reset-password/:token", validate(resetPasswordValidation), resetPassword);

module.exports = router;
