const { QdrantClient } = require("@qdrant/js-client-rest")

class QdrantManager {
    constructor() {
        this.client = new QdrantClient({
            url: "http://localhost:6333",
        })
        this.collectionName = "pdf_document"
    }

    async initialize() {
        try {
            const collections = await this.client.getCollections();
            const exists = collections.collections.some(c => c.name === this.collectionName);
            if (!exists) {
                console.log(`Creating collection: ${this.collectionName}`);
                await this.client.createCollection(this.collectionName, {
                    vectors: {
                        size: process.env.EMBEDDING_PROVIDER === "openai" ? 1536 : 384,
                        distance: "Cosine"
                    },
                    on_disk_payload: true
                })

                // IMPORTANT: Create a payload index for fileId. 
                // This makes searching "within a specific PDF" lightning fast.
                await this.client.createPayloadIndex(this.collectionName, {
                    field_name: "fileId",
                    field_schema: "keyword",
                });
            }
        } catch (error) {
            console.error("Qdrant Initialization Error:", error);
            throw error;
        }
    }
}

const qdrantManager = new QdrantManager();
module.exports = qdrantManager;