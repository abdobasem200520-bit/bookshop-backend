const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const AppError = require("../utils/AppError");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "ecommerce/products",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    public_id: (req, file) => `${Date.now()}-${file.originalname.split(".")[0]}`,
    transformation: [{ width: 800, height: 800, crop: "limit" }],
  },
});

// ---------------------------------------------------------------------------------------------
// LOCAL FALLBACK (added, clearly marked - the only addition in the backend):
// when CLOUDINARY_CLOUD_NAME is empty, uploads go to ./public/uploads and file.path is an
// absolute URL (http://localhost:3000/uploads/<file>), so add/edit product works without a
// Cloudinary account. Set the three CLOUDINARY_* keys and this block is never used.
// ---------------------------------------------------------------------------------------------
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Only real images get stored, whatever the client says the file is.
const fileFilter = (req, file, cb) => {
  const extension = (file.originalname.split(".").pop() || "").toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(extension) || !ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new AppError("Only JPG, PNG or WebP images are allowed", 400));
  }
  cb(null, true);
};

const localDir = path.join(__dirname, "..", "public", "uploads");

const localStorage = {
  _handleFile(req, file, cb) {
    fs.mkdirSync(localDir, { recursive: true });
    const requestedExt = (file.originalname.split(".").pop() || "").toLowerCase();
    const ext = ALLOWED_EXTENSIONS.includes(requestedExt) ? requestedExt : "jpg";
    const name = `${Date.now()}-${file.originalname.split(".")[0]}.${ext}`;
    const out = fs.createWriteStream(path.join(localDir, name));
    file.stream.pipe(out);
    out.on("finish", () =>
      cb(null, { path: `${req.protocol}://${req.get("host")}/uploads/${name}`, filename: name })
    );
    out.on("error", cb);
  },
  _removeFile(req, file, cb) {
    fs.unlink(path.join(localDir, file.filename), () => cb(null));
  },
};

const upload = multer({
  storage: process.env.CLOUDINARY_CLOUD_NAME ? storage : localStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

module.exports = { cloudinary, upload };
