const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { Counter } = require('../models/Counter');
const ApiError = require('../utils/ApiError');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function getCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function verifyBootstrapSecret(candidate) {
  const configured = env.adminBootstrapSecret;
  if (!configured || configured.length < 16) {
    throw new ApiError(403, 'Administrator bootstrap is not enabled on this server.');
  }
  const a = Buffer.from(String(candidate || ''), 'utf8');
  const b = Buffer.from(configured, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new ApiError(403, 'Invalid administrator bootstrap secret.');
  }
}

async function registerUser({ name, email, password, title, department }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Public registration always assigns the standard non-admin role.
  const user = await User.create({
    name,
    email,
    password,
    role: 'engineer',
    ...(title ? { title } : {}),
    ...(department ? { department } : {}),
  });

  const token = signToken(user);
  return { user: user.toPublicJSON(), token };
}

async function bootstrapAdmin({ name, email, password, bootstrapSecret, title, department }) {
  verifyBootstrapSecret(bootstrapSecret);

  const adminExists = await User.exists({ role: 'admin' });
  if (adminExists) {
    throw new ApiError(409, 'An administrator account already exists.');
  }

  // Acquire an atomic one-time lock so concurrent bootstrap requests cannot both succeed.
  let lockAcquired = false;
  try {
    await Counter.create({ _id: 'adminBootstrap', seq: 1 });
    lockAcquired = true;
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Administrator bootstrap has already been executed.');
    }
    throw err;
  }

  try {
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'admin',
      title: title || 'Platform Administrator',
      ...(department ? { department } : {}),
    });

    const token = signToken(user);
    return { user: user.toPublicJSON(), token };
  } catch (err) {
    if (lockAcquired) {
      await Counter.deleteOne({ _id: 'adminBootstrap' });
    }
    throw err;
  }
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastActiveAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  return { user: user.toPublicJSON(), token };
}

module.exports = {
  signToken,
  getCookieOptions,
  registerUser,
  bootstrapAdmin,
  loginUser,
};
