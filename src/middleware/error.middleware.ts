/** Final middleware turns failures into consistent, non-sensitive JSON responses. */
import { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import AppError, { HttpCode, Message } from "../libs/Errors";
import { terminal } from "../libs/terminal";

export const notFound: RequestHandler = (req, _res, next) =>
  next(
    new AppError(
      HttpCode.NOT_FOUND,
      Message.ROUTE_NOT_FOUND(req.method, req.path),
    ),
  );

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) { res.status(error.code).json({ message: error.message }); return; }
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE" ? Message.IMAGE_TOO_LARGE : error.message;
    res.status(HttpCode.BAD_REQUEST).json({ message });
    return;
  }
  if (error?.code === 11000) { res.status(409).json({ message: Message.DUPLICATE_VALUE }); return; }
  if (error?.name === "ValidationError" || error?.name === "CastError") { res.status(400).json({ message: error.message }); return; }
  terminal.error("Unhandled request error", error);
  res.status(500).json({ message: Message.SOMETHING_WENT_WRONG });
};
