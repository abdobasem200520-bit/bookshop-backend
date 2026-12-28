const router = require("express").Router();
const { getAllUsers, getUsersStatistics, getOneUser, getProfile } = require("./users.controller");
const auth = require("../../middlewares/authMiddleware");
const restrictTo = require("../../middlewares/restrictTo");

router.route("/").get(auth, restrictTo("admin"), getAllUsers);
router.route("/statistics").get(auth, restrictTo("admin"), getUsersStatistics);
router.route("/profile").get(auth, getProfile);
router.route("/:id").get(auth, restrictTo("admin"), getOneUser);

module.exports = router;
