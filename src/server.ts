/**
 * Application entry point: validate configuration, connect to MongoDB, then
 * open the HTTP port. This order prevents requests from reaching an app whose
 * database is unavailable.
 */
import mongoose from "mongoose";
import app from "./app";
import { config, validateConfig } from "./libs/config";
import { terminal } from "./libs/terminal";

async function start(): Promise<void> {
  try {
    // Fail early with a clear message if a security-critical setting is missing.
    validateConfig();
    // Use a short timeout so a wrong database address is reported quickly.
    await mongoose.connect(config.mongoUrl, { serverSelectionTimeoutMS: 5000 });
    // Express accepts requests only after MongoDB is ready.
    app.listen(config.port, () => terminal.startup(config.port, config.clientUrl));
  } catch (error) {
    // The process exits because nearly every feature depends on the database.
    terminal.error("Server startup failed", error);
    process.exit(1);
  }
}
// Launch the async bootstrap function from this CommonJS entry file.
void start();
