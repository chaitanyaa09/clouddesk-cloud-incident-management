const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getAllowedOrigins() {
  return env.clientUrl
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function extractOriginFromReferer(referer) {
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const allowedOrigins = getAllowedOrigins();
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    if (!allowedOrigins.includes(origin)) {
      return next(new ApiError(403, 'CSRF validation failed: origin not allowed.'));
    }
  } else if (referer) {
    const refererOrigin = extractOriginFromReferer(referer);
    if (!refererOrigin || !allowedOrigins.includes(refererOrigin)) {
      return next(new ApiError(403, 'CSRF validation failed: referer not allowed.'));
    }
  } else if (env.nodeEnv === 'production') {
    return next(new ApiError(403, 'CSRF validation failed: missing request origin.'));
  }

  // Enforce custom header on cookie-authenticated state-changing requests
  // to block simple cross-site HTML form submissions.
  const hasAuthCookie = Boolean(req.cookies && req.cookies[env.cookieName]);
  if (hasAuthCookie && req.headers['x-requested-with'] !== 'XMLHttpRequest') {
    return next(new ApiError(403, 'CSRF validation failed: missing required request header.'));
  }

  return next();
}

module.exports = { csrfProtection, getAllowedOrigins };
