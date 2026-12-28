const router = require("express").Router();
const { getDashboard } = require("./stats.controller");
const auth = require("../../middlewares/authMiddleware");
const restrictTo = require("../../middlewares/restrictTo");

router.route("/dashboard").get(auth, restrictTo("admin"), getDashboard);

module.exports = router;
