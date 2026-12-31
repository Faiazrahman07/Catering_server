import { MongoClient } from "mongodb";

const MONGO_STATE_KEY = Symbol.for("caterpro.mongo.connection");
const DEFAULT_DB_NAME = "caterpro";

const MONGO_CLIENT_OPTIONS = {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
  maxPoolSize: 10,
  minPoolSize: 0,
  maxIdleTimeMS: 60000,
};

const getMongoState = () => {
  if (!globalThis[MONGO_STATE_KEY]) {
    globalThis[MONGO_STATE_KEY] = {
      client: null,
      database: null,
      connectionPromise: null,
    };
  }

  return globalThis[MONGO_STATE_KEY];
};

const getSafeErrorDetails = (error) => ({
  name: typeof error?.name === "string" ? error.name : "Error",
  code:
    typeof error?.code === "string" || typeof error?.code === "number"
      ? error.code
      : undefined,
});

const logMongoConnectionError = (message, error) => {
  const details = getSafeErrorDetails(error);
  console.error(message, {
    name: details.name,
    ...(details.code !== undefined ? { code: details.code } : {}),
  });
};

const clearMongoState = (state, expectedClient) => {
  if (expectedClient && state.client !== expectedClient) {
    return;
  }

  state.client = null;
  state.database = null;
};

const disposeClientSafely = async (client) => {
  if (!client) {
    return;
  }

  try {
    await client.close();
  } catch (error) {
    logMongoConnectionError("Failed to dispose MongoDB client:", error);
  }
};

const getActiveClient = (state) => {
  const activeClient = state.client;

  if (!activeClient || !state.database) {
    return null;
  }

  const topology = activeClient.topology;
  if (!topology || topology.isDestroyed?.()) {
    clearMongoState(state, activeClient);
    void disposeClientSafely(activeClient);
    return null;
  }

  return activeClient;
};

const connectWithFreshClient = async (state) => {
  let candidate;

  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error("MONGODB_URI is not configured");
    }

    candidate = new MongoClient(mongoUri, MONGO_CLIENT_OPTIONS);
    await candidate.connect();

    const database = candidate.db(process.env.DB_NAME || DEFAULT_DB_NAME);

    state.client = candidate;
    state.database = database;

    console.log("MongoDB connection established");
    return candidate;
  } catch (error) {
    clearMongoState(state, candidate);
    await disposeClientSafely(candidate);
    logMongoConnectionError("MongoDB connection failed:", error);
    throw error;
  }
};

export const ensureMongoConnection = () => {
  const state = getMongoState();
  const activeClient = getActiveClient(state);

  if (activeClient) {
    return Promise.resolve(activeClient);
  }

  if (state.connectionPromise) {
    return state.connectionPromise;
  }

  let connectionPromise;
  connectionPromise = connectWithFreshClient(state).finally(() => {
    if (state.connectionPromise === connectionPromise) {
      state.connectionPromise = null;
    }
  });

  state.connectionPromise = connectionPromise;
  return connectionPromise;
};

export const connectToMongoDB = () => ensureMongoConnection();

export const getClient = () => {
  const state = getMongoState();
  const activeClient = getActiveClient(state);

  if (!activeClient) {
    throw new Error("MongoDB is not connected. Call ensureMongoConnection() first.");
  }

  return activeClient;
};

export const getDB = () => {
  const state = getMongoState();
  const activeClient = getActiveClient(state);

  if (!activeClient) {
    throw new Error("MongoDB is not connected. Call ensureMongoConnection() first.");
  }

  return state.database;
};

export const mongoClientProxy = new Proxy(
  {},
  {
    get(_target, property) {
      const client = getClient();
      const value = client[property];
      return typeof value === "function" ? value.bind(client) : value;
    },
  }
);

export const mongoDatabaseProxy = new Proxy(
  {},
  {
    get(_target, property) {
      const database = getDB();
      const value = database[property];
      return typeof value === "function" ? value.bind(database) : value;
    },
  }
);
