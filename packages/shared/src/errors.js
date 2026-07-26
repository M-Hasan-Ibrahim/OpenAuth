export const errorCodes = {
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};

export class AppError extends Error {
  constructor(message, options = {}) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code ?? errorCodes.INTERNAL_ERROR;
    this.statusCode = options.statusCode ?? statusCodeForErrorCode(this.code);
    this.details = options.details;
  }
}

export function statusCodeForErrorCode(code) {
  switch (code) {
    case errorCodes.BAD_REQUEST:
    case errorCodes.VALIDATION_ERROR:
      return 400;
    case errorCodes.UNAUTHORIZED:
      return 401;
    case errorCodes.FORBIDDEN:
      return 403;
    case errorCodes.NOT_FOUND:
      return 404;
    case errorCodes.CONFLICT:
      return 409;
    case errorCodes.INTERNAL_ERROR:
      return 500;
  }
}

export function normalizeError(error) {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof AggregateError) {
    return new AppError(formatError(error), {
      code: errorCodes.INTERNAL_ERROR,
      cause: error,
    });
  }

  if (error instanceof Error) {
    return new AppError(error.message || error.name, {
      code: errorCodes.INTERNAL_ERROR,
      cause: error,
    });
  }

  return new AppError(String(error), { code: errorCodes.INTERNAL_ERROR });
}

export function serializeError(error) {
  const normalizedError = normalizeError(error);

  return {
    code: normalizedError.code,
    message: normalizedError.message,
    statusCode: normalizedError.statusCode,
    ...(normalizedError.details === undefined ? {} : { details: normalizedError.details }),
  };
}

export function formatError(error) {
  if (error instanceof AggregateError) {
    const nestedMessages = error.errors.map((nestedError) => formatError(nestedError)).join("; ");
    return nestedMessages || error.message || "Unknown aggregate error";
  }

  if (error instanceof Error) {
    return error.message || error.name;
  }

  return String(error);
}
