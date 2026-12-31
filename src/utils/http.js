import { ObjectId } from "mongodb";

export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export const isValidObjectId = (value) =>
  typeof value === "string" &&
  /^[0-9a-fA-F]{24}$/.test(value) &&
  ObjectId.isValid(value);

export const handleControllerError = (
  res,
  error,
  fallbackMessage = "Something went wrong. Please try again later."
) => {
  if (res.headersSent) {
    return;
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).send({
      success: false,
      message: error.message,
    });
  }

  if (error?.code === 11000) {
    return res.status(409).send({
      success: false,
      message: "A record with these details already exists.",
    });
  }

  if (error?.type === "entity.parse.failed") {
    return res.status(400).send({
      success: false,
      message: "Invalid request data. Please check the submitted information.",
    });
  }

  console.error("Unhandled controller error:", error);

  return res.status(500).send({
    success: false,
    message: fallbackMessage,
  });
};
