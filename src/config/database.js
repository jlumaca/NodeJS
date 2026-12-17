import mongoose from "mongoose";

export async function connectDB() {
    if (!process.env.MONGO_URL) throw new Error("Falta MONGO_URL");
    await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 10000 });
}
