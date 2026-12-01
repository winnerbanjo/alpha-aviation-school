// Small helpers shared by the maintenance scripts in this folder.
// Values come from CLI flags first, then environment variables (including .env).
const { parseArgs } = require("node:util");

class UsageError extends Error {}

const parseFlags = (options) => {
  try {
    return parseArgs({ options, allowPositionals: false, strict: true }).values;
  } catch (error) {
    throw new UsageError(error.message);
  }
};

// Returns the trimmed flag value, else the env var, else undefined.
const pick = (flags, flagName, envName) => {
  const raw = flags[flagName] !== undefined ? flags[flagName] : process.env[envName];
  if (raw === undefined || raw === null) return undefined;
  const value = String(raw).trim();
  return value === "" ? undefined : value;
};

const requireValue = (value, flagName, envName) => {
  if (value === undefined) {
    throw new UsageError(`Missing --${flagName} (or set ${envName}).`);
  }
  return value;
};

const requireMongoUri = () => {
  if (!process.env.MONGODB_URI) {
    throw new UsageError("MONGODB_URI is not set (add it to server/.env or the environment).");
  }
  return process.env.MONGODB_URI;
};

// Hostname only, so logs say which database is targeted without exposing credentials.
const describeMongoUri = (uri) => {
  try {
    const { hostname, pathname } = new URL(uri);
    return `${hostname}${pathname || ""}`;
  } catch {
    return "(unparseable MONGODB_URI)";
  }
};

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Runs main(), points to --help on UsageError, always closes the DB connection.
const run = async (main) => {
  const mongoose = require("mongoose");
  try {
    await main();
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(`Error: ${error.message}`);
      console.error("Run with --help for usage.");
      process.exitCode = 2;
    } else {
      console.error("Error:", error.message);
      process.exitCode = 1;
    }
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

module.exports = {
  UsageError,
  parseFlags,
  pick,
  requireValue,
  requireMongoUri,
  describeMongoUri,
  isValidEmail,
  run,
};
