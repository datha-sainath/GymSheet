import { MongoClient } from "mongodb";

// Reuse healthy connections across requests, but retry after an Atlas outage.
let connection;
export async function database() {
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI.trim(), {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 7000,
    });
    connection = client.connect().catch(async (error) => {
      connection = undefined;
      await client.close().catch(() => {});
      throw error;
    });
  }
  return (await connection).db("gymsheet");
}
