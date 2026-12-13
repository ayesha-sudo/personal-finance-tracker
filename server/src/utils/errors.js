export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const badRequest = (msg) => new HttpError(400, msg);
export const notFound = (msg = 'Not found.') => new HttpError(404, msg);

/** Lets async route handlers throw: Express 4 would otherwise miss the rejection. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
