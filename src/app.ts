/**
 * Express application setup. Middleware executes from top to bottom, so body
 * parsing and cookies come before routes while error handling comes last.
 */
import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { config } from "./libs/config";
import { terminal } from "./libs/terminal";
import { errorHandler, notFound } from "./middleware/error.middleware";
import router from "./router";
import routerAdmin from "./router-admin";

const app = express();
// Allow the configured React frontend to send cookies across origins.
app.use(cors({ origin: config.clientUrl, credentials: true }));
// Parse REST JSON and traditional HTML form submissions.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
// Turn the raw Cookie header into req.cookies for JWT authentication.
app.use(cookieParser());
// Log method, URL, response status, and time for easier debugging.
app.use(
  morgan((tokens, req, res) =>
    terminal.request(
      tokens.method(req, res) || "",
      tokens.url(req, res) || "",
      Number(tokens.status(req, res) || 0),
      tokens["response-time"](req, res) || "0",
    ),
  ),
);
// Expose uploaded files and backend-admin styles to browsers.
app.use("/uploads", express.static(path.resolve("uploads")));
app.use("/admin-assets", express.static(path.resolve("src/public/admin")));
// Serve the installed SweetAlert2 browser bundle to the server-rendered admin studio.
app.use(
  "/admin-vendor/sweetalert2",
  express.static(path.resolve("node_modules/sweetalert2/dist")),
);
// EJS keeps administrative workflows server-rendered and independent from the SPA.
app.set("views", path.resolve("src/views"));
app.set("view engine", "ejs");
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", name: "VitaBaraka API" }),
);
// Separate mounts give the REST API and admin studio distinct URL boundaries.
app.use("/api", router);
app.use("/admin", routerAdmin);
// Unknown-route and error middleware must be registered after valid routes.
app.use(notFound);
app.use(errorHandler);
export default app;
