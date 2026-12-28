import { z } from "zod";

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const uuid = z.uuid().transform((value) => value.toLowerCase());
export const groupNumber = z.number().int().positive().max(2147483647);
export const emailAddress = z.string().trim().toLowerCase().email().max(254);
export const nonblankText = z.string().trim().min(1);
export const optionalText = z.string().trim().default("");
export const calendarDate = z.iso.date();
export const time = z.string().regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/);
export const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/).transform((value) => value.toLowerCase());

export const recipientFields = { email: emailAddress.optional(), userId: uuid.optional() };
export const hasOneRecipient = ({email, userId}) => Boolean(email) !== Boolean(userId);

export const parseInput = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new HttpError(400, "INVALID_INPUT", "The request contains invalid or missing fields.");
  }
  return result.data;
};

/**
 * Adapts a request handler to an Express JSON endpoint and forwards errors.
 * @param {Function} handler - Function that receives the Express request.
 * @param {number} status - Successful HTTP status.
 * @returns {import("express").RequestHandler}
 */
export const endpoint = (handler, status = 200) => async (req, res, next) => {
  try {
    const result = await handler(req);
    if (status === 204) {
      return res.status(status).end();
    }
    return res.status(status).json(result);
  } catch (error) {
    return next(error);
  }
};
