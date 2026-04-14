📄 PDF Chat Prototype (No LangChain)

A lightweight PDF Question Answering / Chat system built using Node.js, Qdrant Vector Database, and custom embedding logic — without using LangChain.

This project demonstrates how to build a full RAG (Retrieval-Augmented Generation) pipeline from scratch.

🚀 Features
📄 Upload and process PDF files
✂️ Chunking-based text extraction
🔎 Vector embeddings for semantic search
📦 Powered by Qdrant for similarity search
🤖 Chat with your PDF using retrieved context
⚡ Built without LangChain (fully custom pipeline)
🧠 Pluggable embedding service (OpenAI or local model)
🔌 REST API based backend (Node.js)
🧠 How It Works
PDF Parsing
Extract raw text from uploaded PDF
Chunking
Split text into smaller meaningful chunks
Embedding Generation
Convert chunks into vector embeddings (OpenAI / local model)
Vector Storage
Store embeddings in Qdrant with metadata
User Query Flow
Convert user question into embedding
Perform similarity search in Qdrant
Retrieve top matching chunks
Send context + question to LLM
Return final answer
🏗️ Tech Stack
Backend: Node.js, Express.js
Vector DB: Qdrant
Embeddings: OpenAI / Transformers (Xenova)
PDF Parsing: pdf-parse
Architecture: Custom RAG pipeline (no LangChain)
