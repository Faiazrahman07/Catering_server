
import { generateAIResponse } from "./ai.service.js";

export const chatWithAI = async (req, res) => {
  try {
    
    const {
      message,
      eventType,
      guestCount,
      budget,
      foodPreferences,
    } = req.body;


    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).send({
        success: false,
        message: "Please provide a valid message!",
      });
    }

    if (
      guestCount !== undefined &&
      (!Number.isInteger(guestCount) || guestCount <= 0)
    ) {
      return res.status(400).send({
        success: false,
        message: "Guest count must be a positive number!",
      });
    }

   
    if (
      budget !== undefined &&
      (typeof budget !== "number" || budget <= 0)
    ) {
      return res.status(400).send({
        success: false,
        message: "Budget must be a positive number!",
      });
    }

    
    const response = await generateAIResponse({
      message: message.trim(),
      eventType,
      guestCount,
      budget,
      foodPreferences,
    });

    
    return res.status(200).send({
      success: true,
      message: "AI response generated successfully!",
      data: {
        reply: response,
      },
    });
  } catch (error) {
    console.error("AI Controller Error:", error);

    return res.status(500).send({
      success: false,
      message: "Unable to generate an AI response right now. Please try again.",
    });
  }
};
