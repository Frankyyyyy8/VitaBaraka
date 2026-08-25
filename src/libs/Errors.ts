/** Shared error types let every controller produce predictable API responses. */
export enum HttpCode {
  OK = 200,
  CREATED = 201,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  INTERNAL_SERVER_ERROR = 500,
}

/** Centralized messages keep API responses consistent and easy to maintain. */
export const Message = {
  SOMETHING_WENT_WRONG: "Something went wrong",
  DUPLICATE_VALUE: "A record with this value already exists",
  JWT_SECRET_REQUIRED: "JWT_SECRET is required",
  AUTHENTICATION_REQUIRED: "Authentication required",
  INVALID_OR_EXPIRED_TOKEN: "Invalid or expired token",
  ADMIN_ACCESS_REQUIRED: "Admin access required",
  ADMIN_ACCOUNT_REQUIRED: "This account does not have admin access.",
  LOGIN_FAILED: "Login failed",
  FORBIDDEN: "Forbidden",
  IMAGE_FILES_ONLY: "Only JPEG, PNG, and WebP images are allowed",
  IMAGE_TOO_LARGE: "The image must be 2 MB or smaller",
  MEMBER_DETAILS_REQUIRED:
    "Nick, phone and a password of at least 6 characters are required",
  MEMBER_IDENTITY_IN_USE: "Nick or phone is already in use",
  INVALID_CREDENTIALS: "Invalid nick or password",
  MEMBER_BLOCKED: "Member is blocked",
  MEMBER_NOT_FOUND: "Member not found",
  PROFILE_DETAILS_REQUIRED: "Nickname and phone number are required",
  PROFILE_ADDRESS_TOO_LONG: "Address must be 300 characters or fewer",
  CURRENT_PASSWORD_INCORRECT: "Current password is incorrect",
  NEW_PASSWORD_TOO_SHORT: "New password must be at least 8 characters",
  NEW_PASSWORD_MUST_DIFFER: "New password must be different from the current password",
  PASSWORD_CONFIRMATION_MISMATCH: "New password and confirmation do not match",
  PASSWORD_UPDATED: "Password updated successfully",
  ORDER_DETAILS_REQUIRED: "Items and shipping address are required",
  SHIPPING_ADDRESS_INVALID: "Shipping address must be between 5 and 300 characters",
  INVALID_SUPPLEMENT_ID: "Invalid supplement ID",
  ORDER_NOT_FOUND: "Order not found",
  INVALID_ORDER_ID: "Invalid order ID",
  INVALID_ORDER_STATUS: "Invalid order status",
  INVALID_ORDER_TRANSITION: "This order cannot move to the requested status",
  ORDER_CANNOT_BE_CANCELLED: "Only pending orders can be cancelled",
  ORDER_DELETE_NOT_ALLOWED: "Only delivered or cancelled orders can be removed",
  INVALID_MEMBER_STATUS: "Invalid member status",
  SUPPLEMENT_NOT_FOUND: "Supplement not found",
  SUPPLEMENT_LIKE_FAILED: "The product like could not be updated",
  ARTICLE_NOT_FOUND: "Journal article not found",
  CONTENT_DETAILS_REQUIRED: "Title, excerpt, and content details are required",
  REVIEW_DETAILS_REQUIRED:
    "Supplement, integer rating from 1 to 5, and comment are required",
  REVIEW_ALREADY_EXISTS: "You already reviewed this supplement",
  ROUTE_NOT_FOUND: (method: string, path: string) =>
    `Route ${method} ${path} not found`,
  INVALID_QUANTITY_OR_STOCK: (supplementId: string) =>
    `Invalid quantity or insufficient stock for ${supplementId}`,
  STOCK_CHANGED: (supplementName: string) =>
    `Stock changed for ${supplementName}; please retry`,
} as const;

export default class AppError extends Error {
  constructor(
    public code: HttpCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
