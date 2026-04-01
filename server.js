require("dotenv").config();

const express = require("express");
const mysql = require("mysql2");
const path = require("path");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const app = express();

const PORT = process.env.PORT || 3000;

const dbName = process.env.DB_NAME;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

db.connect(function (err) {
  if (err) {
    console.log("❌ เชื่อมต่อฐานข้อมูลไม่สำเร็จ! เช็ครหัสผ่านด่วน:", err);
    return;
  }
  console.log(`เชื่อมต่อฐานข้อมูล ${dbName} สำเร็จ`);
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (token == null) {
    return res.status(401).json({ error: "ไม่อนุญาตให้เข้าใช้งาน" });
  }

  jwt.verify(token, process.env.JWT_SECRET, function (err, user) {
    if (err) {
      return res.status(403).json({ error: "บัตรปลอม หรือ บัตรหมดอายุแล้ว!" });
    }

    req.user = user;
    next();
  });
}

app.get("/api/patients", function (req, res) {
  db.query("SELECT * FROM patients", function (err, results) {
    if (err) {
      console.log("เกิดข้อผิดพลาด", err);
      return res.status(500).json({ error: "ดึงข้อมูลจากฐานข้อมูลล้มเหลว" });
    }
    res.json(results);
  });
});

app.post("/api/patients", authenticateToken, function (req, res) {
  const newPatientName = req.body.name;

  const sqlQuery = "INSERT INTO patients (name, status) VALUES (?, ?)";

  db.query(sqlQuery, [newPatientName, "รอตรวจ"], function (err, results) {
    if (err) {
      return res.status(500).json({ error: "เพิ่มข้อมูลล้มเหลว" });
    }
    res.json({
      id: results.insertId,
      name: newPatientName,
      status: "รอตรวจ",
    });
  });
});

app.delete("/api/patients/:id", authenticateToken, function (req, res) {
  const targetId = parseInt(req.params.id);

  const sqlQuery = "DELETE FROM patients WHERE id = ?";

  db.query(sqlQuery, [targetId], function (err, results) {
    if (err) {
      return res.status(500).json({ error: "ลบข้อมูลล้มเหลว" });
    }

    if (results.affectedRows > 0) {
      res.json({ message: "ยกเลิกคิวเรียบร้อย" });
    } else {
      res.status(404).json({ error: "ไม่พบข้อมูลคนไข้ที่ต้องการลบ" });
    }
  });
});

app.put("/api/patients/:id", function (req, res) {
  const targetId = parseInt(req.params.id);
  const newStatus = req.body.status;

  const sqlQuery = "UPDATE patients SET status = ? WHERE id = ?";

  db.query(sqlQuery, [newStatus, targetId], function (err, results) {
    if (err) {
      return res.status(500).json({ error: "อัปเดตข้อมูลล้มเหลว" });
    }

    if (results.affectedRows > 0) {
      res.json({
        message: "อัปเดตสถานะคิวที่ " + targetId + " เป็น: " + newStatus,
      });
    } else {
      res.status(404).json({ error: "ไม่พบข้อมูลคนไข้ที่ต้องการอัปเดต" });
    }
  });
});

app.post("/api/register", async function (req, res) {
  const { username, password, name, role } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const sqlQuery =
      "INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)";

    db.query(
      sqlQuery,
      [username, hashedPassword, name, role],
      function (err, results) {
        if (err) {
          console.log(err);
          return res.status(500).json({ error: "เพิ่มพนักงานล้มเหลว" });
        }
        res.json({ message: "เพิ่มพนักงานใหม่เรียบร้อย" });
      },
    );
  } catch (err) {
    res.status(500).json({ error: "ระบบมีปัญหา" });
  }
});

app.post("/api/login", async function (req, res) {
  const loginUsername = req.body.username;
  const loginPassword = req.body.password;

  const sqlQuery = "SELECT * FROM users WHERE username = ?";

  db.query(sqlQuery, [loginUsername], async function (err, results) {
    if (err) {
      return res.status(500).json({ err: "เซิร์ฟเวอร์มีปัญา" });
    }

    if (results.length > 0) {
      const foundUser = results[0];

      const isMatch = await bcrypt.compare(loginPassword, foundUser.password);

      if (isMatch) {
        const payloadData = {
          id: foundUser.id,
          username: foundUser.username,
          role: foundUser.role,
        };

        const token = jwt.sign(payloadData, process.env.JWT_SECRET, {
          expiresIn: "1h",
        });

        res.json({
          message: "เข้าสู่ระบบสำเร็จ",
          name: foundUser.name,
          role: foundUser.role,
          token: token,
        });
      } else {
        res.status(401).json({ error: "รหัสผ่านไม่ถูกต้อง" });
      }
    } else {
      res.status(404).json({ error: "ไม่พบชื่อผู้ใช้งาน" });
    }
  });
});

app.listen(PORT, function () {
  console.log(`เซิร์ฟเวอร์ทำงานอยู่ที่ http://localhost:${PORT}`);
});
