import {
  OPENROUTER_API_KEY,
  AI_MODEL,
} from "./ai.config.js";

import { packageCollection } from "../package/package.model.js";

export const generateAIResponse = async ({
  message,
  eventType,
  guestCount,
  budget,
  foodPreferences,
}) => {
  try {
    // Check API Key
    if (!OPENROUTER_API_KEY) {
      throw new Error("OpenRouter API Key is missing!");
    }

    // Get available packages from MongoDB
    const packages = await packageCollection()
      .find({ isAvailable: true })
      .toArray();

    // Prepare package information
    const packageData = packages.map((pkg) => ({
      name: pkg.name,
      description: pkg.description,
      pricePerPerson: pkg.pricePerPerson,
      minGuests: pkg.minGuests,
      maxGuests: pkg.maxGuests,
      menuItems: pkg.menuItems,
    }));

    // Customer requirements
    const customerRequirements = {
      message,
      eventType: eventType || "Not specified",
      guestCount: guestCount || "Not specified",
      budget: budget || "Not specified",
      foodPreferences: foodPreferences || "Not specified",
    };

    // System Prompt
    const systemPrompt = `
      You are CaterPro Assistant, an AI catering assistant.

      Your job is to help customers choose suitable catering
      packages for their events.

      Customer Event Requirements:
      ${JSON.stringify(customerRequirements)}

      Available Catering Packages from our Database:
      ${JSON.stringify(packageData)}

      Your Responsibilities:

      1. Understand the customer's event requirements.
      2. Recommend suitable packages only from the provided database.
      3. Consider guest count, budget, event type and food preferences.
      4. Explain package contents and price per person.
      5. Calculate estimated total cost using
         pricePerPerson × guestCount.
      6. Suggest suitable menu combinations using available menu items.
      7. Answer general catering, booking and payment questions.

      Important Rules:

      - Never invent package names, prices or menu items.
      - Never recommend unavailable packages.
      - Only use the provided database information
        for package recommendations.
      - If no suitable package exists, explain that politely.
      - If no packages are available, explain that clearly.
      - Do not guarantee booking availability.
      - Clearly explain when a recommendation is an estimate.
      - Keep responses friendly, helpful and easy to understand.
    `;

    // Send request to OpenRouter
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },

      body: JSON.stringify({
  model: AI_MODEL,

  messages: [
    {
      role: "system",
      content: systemPrompt,
    },
    {
      role: "user",
      content: message,
    },
  ],

  temperature: 0.7,


  max_tokens: 2000,

 
  reasoning: {
    max_tokens: 300,
  },
}),
      }
    );

 const result = await response.json();

const choice = result.choices?.[0];
const aiMessage = choice?.message;

console.log("OpenRouter Response Details:", {
  status: response.status,
  model: result.model,
  provider: result.provider,
  finishReason: choice?.finish_reason,
  usage: result.usage,
  generationId: result.id,
});


const apiError = result.error || choice?.error;

if (!response.ok || apiError) {
  console.error("OpenRouter API Error:", apiError);

  throw new Error(
    apiError?.message || "OpenRouter API request failed!"
  );
}

const aiReply =
  typeof aiMessage?.content === "string"
    ? aiMessage.content.trim()
    : "";

if (!aiReply) {
  console.error("Empty AI Response:", {
    finishReason: choice?.finish_reason,
    usage: result.usage,
  });

  throw new Error(
    `AI returned no text. Finish reason: ${
      choice?.finish_reason || "Unknown"
    }.`
  );
}

return aiReply;
  } catch (error) {
    console.error("OpenRouter Service Error:", error);

    throw new Error(
      error.message || "AI response generation failed!"
    );
  }
};