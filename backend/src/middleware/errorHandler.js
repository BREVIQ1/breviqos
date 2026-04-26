function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error';
  res.status(status).json({
    success: false,
    error: { code: err.code || 'SERVER_ERROR', message },
  });
}

module.exports = errorHandler;
