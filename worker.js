require("dotenv").config();
const { Worker } = require("bullmq");
const fs = require("fs");
const { PDFParse } = require("pdf-parse");
const qdrantManager = require("./qdrantClient"); // Import our new manager
const { v4: uuidv4 } = require("uuid");
const bullmqRedis = require("./bullMqRedis");
const embeddingService = require("./embeddingService");



// Professional Worker Setup
const worker = new Worker("file_upload_queue", async (job) => {
    if (job.name !== "file-ready") return;

    const { path, fileId, metadata } = job.data;
    const safeFileId = fileId || "unknown_file"
    if (!fs.existsSync(path)) return;

    try {
        await qdrantManager.initialize();
        const parser = new PDFParse({ url: path });
        const result = await parser.getText();
        const cleanText = result.text.replace(/\s+/g, ' ').trim();
        const chunks = chunkText(cleanText, 1000, 200);

        const points = [];
        for (let i = 0; i < chunks.length; i++) {
            const vector = await embeddingService.getEmbedding(chunks[i]);

            points.push({
                id: uuidv4(), // Generate a valid UUID for Qdrant
                vector: vector,
                payload: {
                    text: chunks[i],
                    chunkIndex: i,
                    fileId: safeFileId, // You can still search by this keyword in the payload
                    processedAt: new Date().toISOString(),
                    ...metadata
                }
            });
        }

        // Batch upsert for performance
        await qdrantManager.client.upsert(qdrantManager.collectionName, {
            wait: true,
            points: points
        });

        console.log(`✅ Stored ${chunks.length} chunks for ${safeFileId}`);
        fs.unlinkSync(path);

    } catch (error) {
        console.error("❌ Worker Error:", error);
        throw error;
    }
}, { concurrency: 5, connection: bullmqRedis });

function chunkText(text, size, overlap) {
    const chunks = [];
    for (let i = 0; i < text.length; i += (size - overlap)) {
        chunks.push(text.substring(i, i + size));
        if (i + size >= text.length) break;
    }
    return chunks;
}
