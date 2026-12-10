'use strict';
const multer = require('multer');

const imageUpload = multer({
  storage: multer.memoryStorage(), // لا شيء يُكتب على القرص
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

async function saveImage(buffer, folder) {
  if (!process.env.CLOUDINARY_URL?.startsWith('cloudinary://')) throw new Error('CLOUDINARY_URL is missing');
  const sharp = require('sharp');
  const { v2: cloudinary } = require('cloudinary');
  // sharp يتحقق أن الملف صورة فعلا، ويحذف بيانات EXIF ومنها الموقع
  const webp = await sharp(buffer).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `impact-dz/${folder}`, resource_type: 'image' }, (err, result) => (err ? reject(err) : resolve(result.secure_url)))
      .end(webp);
  });
}
module.exports = { imageUpload, saveImage };
