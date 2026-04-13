const express = require("express");
const cors = require("cors");
const multer = require('multer');
const { Queue } = require('bullmq');
const bullmqRedis = require("./bullMqRedis");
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
app.use(cors());
app.get("/", (req, res) => {
  return res.status(200).json({ msg: "All good" })
})
app.post('/upload/pdf', upload.single("pdf"), async (req, res) => {
  await queue.add("file-ready", {
    filename: req.file.originalname,
    destination: req.file.destination,
    path: req.file.path
  });
  return res.status(200).json({ msg: "uploaded" })
})
app.listen(8000, () => {
  console.log(`🟢 Server is running on port ${8000}`)
})