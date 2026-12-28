const router = require("express").Router();
const {
  getAllUsers,
  getUsersStatistics,
  getOneUser,
  updateUserRole,
  deleteUser,
  getProfile,
} = require("./users.controller");
const auth = require("../../middlewares/authMiddleware");
const restrictTo = require("../../middlewares/restrictTo");

router.route("/").get(auth, restrictTo("admin"), getAllUsers);
router.route("/statistics").get(auth, restrictTo("admin"), getUsersStatistics);
router.route("/profile").get(auth, getProfile);
router.route("/:id/role").patch(auth, restrictTo("admin"), updateUserRole);
router
  .route("/:id")
  .get(auth, restrictTo("admin"), getOneUser)
  .delete(auth, restrictTo("admin"), deleteUser);

module.exports = router;
