import { env, envWarnings } from "./env.js";

console.log("Environment variables OK.");
console.log(`Loaded environment: ${env.NODE_ENV}`);

if (envWarnings.length > 0) {
  console.warn("Warnings:");

  for (const warning of envWarnings) {
    console.warn(`- ${warning}`);
  }
}
