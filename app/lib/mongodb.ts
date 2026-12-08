import { MongoClient } from "mongodb";

declare global {
    var _mongoClientPromise : Promise<MongoClient> |  undefined;
}

const uri = process.env.MONGODB_URI;
const options = {};

let client :MongoClient;
let clientPromise: Promise<MongoClient>;

if (!uri) {
    throw new Error("Please add Mongo URI to .env.local");
}

client = new MongoClient(uri,options);
clientPromise = client.connect();

export default clientPromise;