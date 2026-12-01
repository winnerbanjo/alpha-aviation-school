const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const User = require("../models/User");
const { parseFlags, pick, requireValue, requireMongoUri, describeMongoUri, run } = require("./lib/cli");

const USAGE = `
Show whether an admin account exists for an email address.

Usage:
  node scripts/checkAdmin.js --email <email>

The email can also come from CHECK_ADMIN_EMAIL.
`;

const main = async () => {
  const flags = parseFlags({
    email: { type: "string" },
    help: { type: "boolean", short: "h", default: false },
  });

  if (flags.help) {
    console.log(USAGE.trim());
    return;
  }

  const email = requireValue(pick(flags, "email", "CHECK_ADMIN_EMAIL"), "email", "CHECK_ADMIN_EMAIL").toLowerCase();

  const uri = requireMongoUri();
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${describeMongoUri(uri)})`);

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    console.log(`No account found for ${email}.`);
    process.exitCode = 1;
    return;
  }

  console.log(user.role === "admin" ? "Admin found:" : `Account found, but its role is "${user.role}", not admin:`);
  console.log("- Email:", user.email);
  console.log("- Role:", user.role);
  console.log("- FirstName:", user.firstName);
  console.log("- LastName:", user.lastName);
  console.log("- Admin level:", user.adminLevel);
  console.log("- Has password:", !!user.password);

  if (user.role !== "admin") process.exitCode = 1;
};

run(main);
