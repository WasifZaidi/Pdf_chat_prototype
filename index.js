require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require('multer');
const { Queue } = require('bullmq');
const bullmqRedis = require("./bullMqRedis");
const { v4: uuidv4 } = require("uuid");
const embeddingService = require("./embeddingService");
const qdrantManager = require("./qdrantClient");

const queue = new Queue("file_upload_queue", {
  connection: bullmqRedis,
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, `${uniqueSuffix} - ${file.fieldname}`)
  }
})


const upload = multer({ storage });


const app = express();
app.use(express.json());
app.use(cors());
app.get("/", (req, res) => {
  return res.status(200).json({ msg: "All good" })
})
app.post('/upload/pdf', upload.single("pdf"), async (req, res) => {
  try {
    const fileId = uuidv4();
    await queue.add("file-ready", {
      fileId,
      filename: req.file.originalname,
      destination: req.file.destination,
      path: req.file.path
    });
    return res.status(200).json({
      msg: "uploaded",
      fileId
    });
  } catch (err) {
    console.error(err);
  }
});
app.post('/chat', async (req, res) => {
  try {
    const { fileId, message } = req.body;
    console.log("message:", message);
    const queryVector = await embeddingService.getEmbedding(message);
    const searchResult = await qdrantManager.client.search("pdf_document", {
      vector: queryVector,
      limit: 5,
      filter: {
        must: [
          {
            key: "fileId",
            match: {
              value: fileId
            }
          }
        ]
      }
    })
    const context = searchResult.map(p => p.payload.text).join("\n");
    return res.status(200).json({
      msg: "chat endpoint is running",
      context: context
    });
  } catch (err) {
    console.error(err);
  }
})
app.listen(8000, () => {
  console.log(`🟢 Server is running on port ${8000}`)
})