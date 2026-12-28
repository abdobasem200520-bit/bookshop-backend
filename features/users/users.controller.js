const UsersService = require("./users.service");

exports.getAllUsers = async (req, res, next) => {
  const result = await UsersService.getAllUsers(req.query);
  res.status(200).json({ success: true, ...result });
};

exports.getUsersStatistics = async (req, res, next) => {
  const stats = await UsersService.getUsersStatistics();
  res.status(200).json({ success: true, data: stats });
};

exports.getOneUser = async (req, res, next) => {
  const user = await UsersService.getOneUser(req.params.id);
  res.status(200).json({ success: true, data: user });
};

exports.updateUserRole = async (req, res, next) => {
  const user = await UsersService.updateUserRole(req.params.id, req.body.role, req.user._id);
  res.status(200).json({ success: true, message: "User role updated", data: user });
};

exports.deleteUser = async (req, res, next) => {
  const user = await UsersService.deleteUser(req.params.id, req.user._id);
  res.status(200).json({ success: true, message: "User deleted", data: user });
};

exports.getProfile = async (req, res, next) => {
  const { name, email, role } = req.user;
  res.status(200).json({ success: true, data: { name, email, role } });
};
