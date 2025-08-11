/** @format */

import "dotenv/config";
import { createApp } from "./app";

async function startServer() {
  try {
    const app = await createApp();
    const port = parseInt(process.env.PORT || "5000", 10);

    app.listen(port, "0.0.0.0", () => {
      console.log(`🚀 Server running on port ${port}`);
      console.log(`📝 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 Health check: http://localhost:${port}/health`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== "production") {
  startServer();
}
