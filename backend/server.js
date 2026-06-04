require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

/*
====================================
TẠO THƯ MỤC uploads NẾU CHƯA CÓ
====================================
*/

const uploadFolder = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder);
}

/*
====================================
KIỂM TRA BACKEND
====================================
*/

app.get("/", (req, res) => {
  res.send("Backend Pinata đang chạy OK");
});

/*
====================================
MULTER UPLOAD
====================================
*/

const upload = multer({
  dest: uploadFolder,
});

/*
====================================
UPLOAD FILE LÊN PINATA / IPFS
====================================
*/

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    /*
    ============================
    KIỂM TRA FILE
    ============================
    */

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Chưa chọn file",
      });
    }

    /*
    ============================
    TẠO FORMDATA
    ============================
    */

    const data = new FormData();

    data.append(
      "file",
      fs.createReadStream(req.file.path)
    );

    /*
    ============================
    GỬI FILE LÊN PINATA
    ============================
    */

    const response = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      data,
      {
        maxBodyLength: Infinity,

        headers: {
          pinata_api_key:
            process.env.PINATA_API_KEY,

          pinata_secret_api_key:
            process.env.PINATA_SECRET_API_KEY,

          ...data.getHeaders(),
        },
      }
    );

    /*
    ============================
    LẤY CID
    ============================
    */

    const cid = response.data.IpfsHash;

    /*
    ============================
    TẠO LINK IPFS
    ============================
    */

    const imageUrl =
      `https://gateway.pinata.cloud/ipfs/${cid}`;

    /*
    ============================
    XÓA FILE TẠM
    ============================
    */

    fs.unlinkSync(req.file.path);

    /*
    ============================
    TRẢ KẾT QUẢ
    ============================
    */

    return res.json({
      success: true,
      cid,
      imageUrl,
    });

  } catch (error) {
    console.error("UPLOAD ERROR:");

    if (error.response) {
      console.error(error.response.data);
    } else {
      console.error(error.message);
    }

    return res.status(500).json({
      success: false,
      error:
        error.response?.data ||
        error.message,
    });
  }
});

/*
====================================
PORT
====================================
*/

const PORT = process.env.PORT || 5000;

/*
====================================
START SERVER
====================================
*/

const server = app.listen(
  PORT,
  "127.0.0.1",
  () => {
    console.log(
      `Backend Pinata running at http://localhost:${PORT}`
    );
  }
);

/*
====================================
SERVER ERROR
====================================
*/

server.on("error", (error) => {
  console.error("SERVER ERROR:", error);
});

/*
====================================
GIỮ SERVER KHÔNG TỰ THOÁT
====================================
*/

setInterval(() => {}, 1000);