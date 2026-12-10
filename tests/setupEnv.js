// WHAT: Fake environment values loaded before any test file.
// WHY: config/env.js validates at import time; tests must never need a real .env or database.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_secret_that_is_long_enough_for_validation_123";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "test_user";
process.env.DB_PASSWORD = "test_password";
process.env.RATE_LIMIT_ENABLED = "false";
process.env.REDIS_URL = "";
process.env.RABBITMQ_URL = "";
