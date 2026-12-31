import "dotenv/config";
import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";
import { createPaymentIndexes } from "./modules/payment/payment.model.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectToMongoDB();
    await createPaymentIndexes();

    app.listen(PORT, () => {
      console.log(`CaterPro Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server Startup Failed:", {
      name: typeof error?.name === "string" ? error.name : "Error",
    });
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
