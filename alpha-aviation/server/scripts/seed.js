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
  run,
} = require("./lib/cli");

const MIN_PASSWORD_LENGTH = 8;

const USAGE = `
Seed a LOCAL development database with one demo admin and five demo students.

This DELETES EVERY USER in the target database first, so it refuses to run
unless you pass --confirm-wipe, and it always refuses when NODE_ENV=production.

Usage:
  SEED_PASSWORD=<password> node scripts/seed.js --confirm-wipe

All demo accounts get the password from SEED_PASSWORD (or --password), at
least ${MIN_PASSWORD_LENGTH} characters. The password is never printed.
`;

const DEMO_USERS = [
  {
    email: "admin@alpha.com",
    role: "admin",
    firstName: "Admin",
    lastName: "User",
    enrolledCourse: "",
    paymentStatus: "Paid",
    amountDue: 0,
    enrollmentDate: new Date(),
  },
  {
    email: "student1@alpha.com",
    role: "student",
    firstName: "John",
    lastName: "Doe",
    enrolledCourse: "Air Ticketing & Reservation Management",
    paymentStatus: "Pending",
    amountDue: 5000,
    enrollmentDate: new Date("2024-01-15"),
  },
  {
    email: "student2@alpha.com",
    role: "student",
    firstName: "Jane",
    lastName: "Smith",
    enrolledCourse: "Customer Service & Communication in Aviation",
    paymentStatus: "Pending",
    amountDue: 7500,
    enrollmentDate: new Date("2024-02-01"),
  },
  {
    email: "student3@alpha.com",
    role: "student",
    firstName: "Michael",
    lastName: "Johnson",
    enrolledCourse: "Hospitality & Tourism Management",
    paymentStatus: "Paid",
    amountDue: 0,
    enrollmentDate: new Date("2024-01-20"),
  },
  {
    email: "student4@alpha.com",
    role: "student",
    firstName: "Sarah",
    lastName: "Williams",
    enrolledCourse: "Travel Agency Operations",
    paymentStatus: "Pending",
    amountDue: 6000,
    enrollmentDate: new Date("2024-02-10"),
  },
  {
    email: "student5@alpha.com",
    role: "student",
    firstName: "David",
    lastName: "Brown",
    enrolledCourse: "Visa Processing & Documentation",
    paymentStatus: "Pending",
    amountDue: 5500,
    enrollmentDate: new Date("2024-02-15"),
  },
];

const main = async () => {
  const flags = parseFlags({
    password: { type: "string" },
    "confirm-wipe": { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  });

  if (flags.help) {
    console.log(USAGE.trim());
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new UsageError("Refusing to seed while NODE_ENV=production.");
  }
  if (!flags["confirm-wipe"]) {
    throw new UsageError("This deletes every user in the database. Pass --confirm-wipe to continue.");
  }

  const password = requireValue(pick(flags, "password", "SEED_PASSWORD"), "password", "SEED_PASSWORD");
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new UsageError(`SEED_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  const uri = requireMongoUri();
  await mongoose.connect(uri);
  console.log(`Connected to MongoDB (${describeMongoUri(uri)})`);

  const { deletedCount } = await User.deleteMany({});
  console.log(`Cleared ${deletedCount} existing users`);

  for (const data of DEMO_USERS) {
    // create() runs the pre-save hook, so each password is hashed.
    const user = await User.create({ ...data, password });
    console.log(`✅ ${user.role} created: ${user.email}`);
  }

  console.log("\n🎉 Database seeded. Every demo account uses the password from SEED_PASSWORD.");
};

run(main);
