const StatsService = require("./stats.service");

exports.getDashboard = async (req, res, next) => {
  const stats = await StatsService.getDashboard();
  res.status(200).json({ success: true, data: stats });
};
