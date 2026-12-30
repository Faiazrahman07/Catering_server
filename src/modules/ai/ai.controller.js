import { generateAIResponse } from "./ai.service.js";

export const chatWithAI = async (req, res) => {
  try {
    // Step 1: Get customer message
    const { message } = req.body;

    // Step 2: Validate message
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).send({
        success: false,
        message: "Please provide a valid message!",
      });
    }

    // Step 3: Generate AI response
    const response = await generateAIResponse(message.trim());

    // Step 4: Send response
    res.status(200).send({
      success: true,
      message: "AI response generated successfully!",
      data: {
        reply: response,
      },
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message || "Something went wrong!",
    });
  }
};