const { Worker } = require("bullmq");
const fs = require("fs");
const { PDFParse } = require("pdf-parse");
const { OpenAI } = require("openai");
const qdrantManager = require("./qdrantClient"); // Import our new manager
const { pipeline } = require("@xenova/transformers");
const bullmqRedis = require("./bullMqRedis");

const USE_OPENAI = process.env.EMBEDDING_PROVIDER === "openai";
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

class EmbeddingService {
    constructor() { this.pipe = null; }
    async getEmbedding(text) {
        if (USE_OPENAI) {
            const res = await openai.embeddings.create({ model: "text-embedding-3-small", input: text });
            return res.data[0].embedding;
        }
        if (!this.pipe) this.pipe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
        const output = await this.pipe(text, { pooling: 'mean', normalize: true });
        return Array.from(output.data);
    }
}

const embeddingService = new EmbeddingService();

// Professional Worker Setup
const worker = new Worker("file_upload_queue", async (job) => {
    if (job.name !== "file-ready") return;

    const { path, fileId, metadata } = job.data;
    if (!fs.existsSync(path)) return;

    try {
        const parser = new PDFParse(path);
        const result = await parser.getText();
        const cleanText = result.text.replace(/\s+/g, ' ').trim();
        const chunks = chunkText(cleanText, 1000, 200);

        const points = [];
        for (let i = 0; i < chunks.length; i++) {
            const vector = await embeddingService.getEmbedding(chunks[i]);
            points.push({
                id: `${fileId}-${i}`, // Use UUIDs if fileId isn't enough to prevent collisions
                vector: vector,
                payload: {
                    text: chunks[i],
                    chunkIndex: i,
                    fileId: fileId,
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

        console.log(`✅ Stored ${chunks.length} chunks for ${fileId}`);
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