import { randomBytes } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";

// La demo y las pruebas usan un mongod temporal, sin leer el archivo .env.
export async function startTempMongo() {
    const mongo = await MongoMemoryServer.create({
        instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] }
    });
    process.env.NODE_ENV = "development";
    process.env.MONGO_URL = mongo.getUri();
    process.env.JWT_SECRET = randomBytes(48).toString("hex");
    process.env.RESET_PASSWORD_SECRET = randomBytes(48).toString("hex");
    delete process.env.MAIL_PASSWORD;
    delete process.env.MAIL_USER;
    try {
        await mongoose.connect(process.env.MONGO_URL);
    } catch (error) {
        await mongo.stop();
        throw error;
    }
    return async () => {
        await mongoose.disconnect();
        await mongo.stop();
    };
}
