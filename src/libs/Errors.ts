/** Shared error types let every controller produce predictable API responses. */
export enum HttpCode { OK = 200, CREATED = 201, BAD_REQUEST = 400, UNAUTHORIZED = 401, FORBIDDEN = 403, NOT_FOUND = 404, CONFLICT = 409, INTERNAL_SERVER_ERROR = 500 }

export default class AppError extends Error {
  constructor(public code: HttpCode, message: string) {
    super(message);
    this.name = "AppError";
  }
}
