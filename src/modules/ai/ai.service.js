import { genAI, AI_MODEL } from "./ai.config.js";
import { packageCollection } from "../package/package.model.js";

export const generateAIResponse = async (userMessage) => {
  try {
  
    const packages = await packageCollection()
      .find({ isAvailable: true })
      .toArray();

    if (packages.length === 0) {
      return "Sorry! Currently, no catering packages are available.";
    }

    
    const packageData = packages.map((pkg) => ({
      name: pkg.name,
      description: pkg.description,
      pricePerPerson: pkg.pricePerPerson,
      minGuests: pkg.minGuests,
      maxGuests: pkg.maxGuests,
      menuItems: pkg.menuItems,
    }));

    
    const prompt = `
      You are CaterPro Assistant, an AI assistant for a catering platform.

      Available packages from our database:
      ${JSON.stringify(packageData)}

      Customer question:
      ${userMessage}

      Instructions:
      1. Recommend packages only from the provided database.
      2. Never invent package names or prices.
      3. Use actual package information when answering.
      4. If no suitable package exists, explain that politely.
      5. Help customers with event and catering-related questions.
      6. Keep answers friendly and easy to understand.
    `;

    const response = await genAI.models.generateContent({
      model: AI_MODEL,
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("AI response generation failed!");
  }
};