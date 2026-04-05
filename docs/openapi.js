import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const openApiFilePath = path.resolve(__dirname, "../apidog-auth-routes.json");

export function getOpenApiSpec() {
  const fileContents = fs.readFileSync(openApiFilePath, "utf8");
  return JSON.parse(fileContents);
}
