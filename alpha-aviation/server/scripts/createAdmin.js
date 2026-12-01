const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const User = require("../models/User");
const {
  UsageError,
  parseFlags,
  pick,
  requireValue,
  requireMongoUri,
  describeMongoUri,
  isValidEmail,
  run,
} = require("./lib/cli");

const MIN_PASSWORD_LENGTH = 12;
const LEVELS = ["super", "standard"];
const PERMISSIONS = {
  super: ["view", "edit", "delete", "manage"],
  standard: ["view", "edit"],
};

const USAGE = `
Create an admin account, or update an existing one with --update.

Usage:
  node scripts/createAdmin.js --email <email> --first-name <name> [--last-name <name>] [--level super|standard] [--update]

Values can also come from environment variables (flags win):
  CREATE_ADMIN_EMAIL, CREATE_ADMIN_PASSWORD, CREATE_ADMIN_FIRST_NAME,
  CREATE_ADMIN_LAST_NAME, CREATE_ADMIN_LEVEL

Pass the password through CREATE_ADMIN_PASSWORD rather than --password so it
does not end up in shell history or the process list. It must be at least
${MIN_PASSWORD_LENGTH} characters. The password is never printed.

Existing accounts are never deleted. If the email already belongs to an admin
the script stops unless --update is given, which resets that admin's password,
name and level. An email that belongs to a non-admin account is always refused.
`;

const main = async () => {
  const flags = parseFlags({
    email: { type: "string" },
    password: { type: "string" },
    "first-name": { type: "string" },
    "last-name": { type: "string" },
    level: { type: "string" },
    update: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  });

  if (flags.help) {
    console.log(USAGE.trim());
    return;
  }

  const email = requireValue(pick(flags, "email", "CREATE_ADMIN_EMAIL"), "email", "CREATE_ADMIN_EMAIL").toLowerCase();
  const password = requireValue(pick(flags, "password", "CREATE_ADMIN_PASSWORD"), "password", "CREATE_ADMIN_PASSWORD");
  const firstName = requireValue(
    pick(flags, "first-name", "CREATE_ADMIN_FIRST_NAME"),
    "first-name",
    "CREATE_ADMIN_FIRST_NAME",
  );
  const lastName = pick(flags, "last-name", "CREATE_ADMIN_LAST_NAME") || "";
  const level = (pick(flags, "level", "CREATE_ADMIN_LEVEL") || "super").toLowerCase();

  if (!isValidEmail(email)) {
    throw new UsageError(`"${email}" is not a valid email address.`);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new UsageError(`The password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (!LEVELS.includes(level)) {
    throw new UsageError(`--level must be one of: ${LEVELS.join(", ")}.`);
  }

  const uri = requireMongoUri();
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${describeMongoUri(uri)})`);

  const existing = await User.findOne({ email });

  if (existing && existing.role !== "admin") {
    throw new Error(
      `${email} already belongs to a ${existing.role} account. Refusing to turn it into an admin; use a different email.`,
    );
  }

  if (existing && !flags.update) {
    throw new Error(`An admin with ${email} already exists. Nothing was changed. Re-run with --update to reset its password, name and level.`);
  }

  const admin = existing || new User({ email, role: "admin" });
  admin.password = password; // hashed by the User pre-save hook
  admin.firstName = firstName;
  admin.lastName = lastName;
  admin.adminLevel = level;
  admin.permissions = PERMISSIONS[level];
  await admin.save();

  console.log(existing ? "Admin updated:" : "Admin created:");
  console.log(`- Email: ${admin.email}`);
  console.log(`- Name: ${[admin.firstName, admin.lastName].filter(Boolean).join(" ")}`);
  console.log(`- Admin level: ${admin.adminLevel}`);
  console.log("- Password: set (not shown)");
};

run(main);
