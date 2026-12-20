import { MongoClient } from "mongodb";
let client;
export function database() {
  client ??= new MongoClient(process.env.MONGODB_URI.trim(), {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 7000,
  });
  return client.db("gymsheet");
}
