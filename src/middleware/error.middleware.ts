/** Final middleware turns failures into consistent, non-sensitive JSON responses. */
import { ErrorRequestHandler, RequestHandler } from "express";
import AppError, { HttpCode } from "../libs/Errors";
import { terminal } from "../libs/terminal";

export const notFound: RequestHandler = (req, _res, next) => next(new AppError(HttpCode.NOT_FOUND, `Route ${req.method} ${req.path} not found`));

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) { res.status(error.code).json({ message: error.message }); return; }
  if (error?.code === 11000) { res.status(409).json({ message: "A record with this value already exists" }); return; }
  if (error?.name === "ValidationError" || error?.name === "CastError") { res.status(400).json({ message: error.message }); return; }
  terminal.error("Unhandled request error", error);
  res.status(500).json({ message: "Something went wrong" });
};
