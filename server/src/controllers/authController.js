const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.registerUser(req.body);
  res.cookie(env.cookieName, token, authService.getCookieOptions());

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully',
    data: { user },
  });
});

const bootstrapAdmin = asyncHandler(async (req, res) => {
  const { user, token } = await authService.bootstrapAdmin(req.body);
  res.cookie(env.cookieName, token, authService.getCookieOptions());

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Administrator account bootstrapped successfully',
    data: { user },
  });
});

const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.loginUser(req.body);
  res.cookie(env.cookieName, token, authService.getCookieOptions());

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged in successfully',
    data: { user },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    path: '/',
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
    data: null,
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user retrieved',
    data: { user: req.user.toPublicJSON() },
  });
});

module.exports = {
  register,
  bootstrapAdmin,
  login,
  logout,
  getMe,
};
