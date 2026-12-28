import { runServerCommand } from "./server/server.js";

const command = process.argv[2] ?? "start";
try {
  if (!["start", "migrate", "admin", "seed"].includes(command)) {
    throw new Error("Unknown backend command.");
  }
  await runServerCommand(command, process.env);
} catch (error) {
  const message = error.code === "42P01"
    ? "PostgreSQL schema is missing. Run npm run db:migrate."
    : error.message;
  console.error("Make Program backend could not start:", message);
  process.exitCode = 1;
}
