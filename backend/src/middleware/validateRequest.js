import { ApiError } from '../utils/ApiError.js';

export function validateRequest(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const formatted = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(400, 'Request validation failed', formatted));
    }
    req.validatedBody = result.data;
    return next();
  };
}
