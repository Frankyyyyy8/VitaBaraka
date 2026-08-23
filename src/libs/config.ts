/** Shared non-secret configuration; environment variables remain the source of secrets. */
import dotenv from "dotenv";
import { Message } from "./Errors";

dotenv.config();

export const MORGAN_FORMAT = ":method :url :status :response-time ms";

export const config = {
  port: Number(process.env.PORT) || 3013,
  mongoUrl: process.env.MONGO_URL || "mongodb://127.0.0.1:27017/vitabaraka_standard",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  nodeEnv: process.env.NODE_ENV || "development",
};

export function validateConfig(): void {
  if (!config.jwtSecret) throw new Error(Message.JWT_SECRET_REQUIRED);
}
