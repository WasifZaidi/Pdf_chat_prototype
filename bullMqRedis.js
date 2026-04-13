const Redis = require("ioredis");

const REDIS_URL = "redis://localhost:6379";
let lastErrorLog = 0;

const bullmqRedis = new Redis(REDIS_URL, {
    maxRetriesPerRequest: null, // Critical for BullMQ
    enableReadyCheck: true,
    retryStrategy: (times) => {
        if (times % 5 === 0) console.warn(`⚠️ [BullMQ Redis] Retry attempt #${times}`);
        return Math.min(times * 200, 5000);
    },
});

bullmqRedis.on("error", (err) => {
    const now = Date.now();
    if (now - lastErrorLog > 30000) {
        console.error("🔴 [BullMQ Redis] Error:", err.message);
        lastErrorLog = now;
    }
});

bullmqRedis.on("ready", () => {
    console.log("🟢 [BullMQ Redis] Ready");
    lastErrorLog = 0;
});

module.exports = bullmqRedis;