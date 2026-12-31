export const OPENROUTER_API_KEY =
  process.env.OPENROUTER_API_KEY;

export const AI_MODEL =
  process.env.OPENROUTER_MODEL || "openrouter/free";

console.log(
  "OpenRouter API Key Loaded:",
  Boolean(OPENROUTER_API_KEY)
);