import "dotenv/config";
import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {  
    const connectedClient = await connectToMongoDB();
  const database = connectedClient.db("caterpro");
  
    app.listen(PORT, () => {
      console.log(`CaterPro Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();