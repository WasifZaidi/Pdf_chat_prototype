const { OpenAI } = require("openai");
const { pipeline } = require("@xenova/transformers");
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
module.exports = embeddingService;