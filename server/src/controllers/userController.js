const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Profile retrieved',
    data: { user: req.user.toPublicJSON() },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'title', 'department', 'themePreference'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }

  await req.user.save();

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user: req.user.toPublicJSON() },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  return sendSuccess(res, {
    message: 'Password updated successfully',
    data: null,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};
