import { MongoClient } from "mongodb";

export const client = new MongoClient(process.env.MONGODB_URI);

const database = client.db(process.env.DB_NAME || "caterpro");

export async function connectToMongoDB() {
  try {
    await client.connect();

    console.log("You successfully connected to MongoDB!");

    return database;
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    throw error;
  }
}

export const getDB = () => {
  return database;
};