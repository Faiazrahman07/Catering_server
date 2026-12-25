import { MongoClient } from 'mongodb';
const client = new MongoClient(process.env.MONGODB_URI);

let database;
export async function connectToMongoDB() {
  try {
    await client.connect();

    database = client.db("caterpro");
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}
export const getDB = () => {
  if (!database) {
    throw new Error("Database is not connected!");
  }

  return database;
};
