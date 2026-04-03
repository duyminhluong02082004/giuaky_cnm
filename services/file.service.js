const { PutObjectCommand } = require("@aws-sdk/client-s3");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { s3Client } = require("../utils/aws-helper");

async function uploadFileToS3(file, folder = "rooms") {
  if (!file) return "";

  const ext = path.extname(file.originalname || "").toLowerCase();
  const baseName = path
    .basename(file.originalname || "image", ext)
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "");

  const fileName = `${uuidv4()}-${baseName || "image"}${ext || ".jpg"}`;
  const key = `${folder}/${fileName}`;

  const command = new PutObjectCommand({
    Bucket: process.env.BUCKET_NAME,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  });

  await s3Client.send(command);

  return `https://${process.env.BUCKET_NAME}.s3.${process.env.REGION}.amazonaws.com/${key}`;
}

module.exports = {
  uploadFileToS3,
};