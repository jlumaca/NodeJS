import { after } from "node:test";
import { startTempMongo } from "../scripts/temp-mongo.js";

const stop = await startTempMongo();
after(stop);
const { createApp } = await import("../src/server.js");
export const app = createApp();
