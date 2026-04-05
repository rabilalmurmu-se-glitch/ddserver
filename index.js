import express from "express";
import ngrok from "@ngrok/ngrok";
import swaggerUi from "swagger-ui-express";
import { initTables } from "./config/initTables.js";
import { getOpenApiSpec } from "./docs/openapi.js";
import authRoutes from "./routes/authRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";

const app = express();
const openApiSpec = getOpenApiSpec();
const port = Number(process.env.PORT || 3000);
const shouldUseNgrok =
    process.env.ENABLE_NGROK === "true" || Boolean(process.env.NGROK_AUTHTOKEN);

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);
app.get("/api-docs.json", (req, res) => {
    res.json(openApiSpec);
});
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

async function startServer() {
    await initTables();

    const server = await new Promise((resolve, reject) => {
        const httpServer = app.listen(port, () => {
            console.log(`Server running on http://localhost:${port}`);
            resolve(httpServer);
        });

        httpServer.on("error", reject);
    });

    let listener;

    if (shouldUseNgrok) {
        if (!process.env.NGROK_AUTHTOKEN) {
            throw new Error(
                "NGROK_AUTHTOKEN is required when ENABLE_NGROK=true. Export it before starting the server.",
            );
        }

        listener = await ngrok.forward({
            addr: port,
            authtoken_from_env: true,
        });

        console.log(`Public URL: ${listener.url()}`);
    }

    const shutdown = async () => {
        if (listener) {
            await listener.close();
        }

        server.close(() => {
            process.exit(0);
        });
    };

    process.on("SIGINT", () => {
        shutdown().catch((error) => {
            console.error("Failed to close ngrok tunnel cleanly:", error);
            process.exit(1);
        });
    });

    process.on("SIGTERM", () => {
        shutdown().catch((error) => {
            console.error("Failed to close ngrok tunnel cleanly:", error);
            process.exit(1);
        });
    });
}

startServer();
