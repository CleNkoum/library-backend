const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database("./annuaire.db");

// VERSION CONTROL FILE
const VERSION_FILE = "./version.json";

// Initialize version if not exists
if (!fs.existsSync(VERSION_FILE)) {
    fs.writeFileSync(VERSION_FILE, JSON.stringify({ version: 1 }));
}

// SECRET ACCESS CODE
const SECRET_CODE = process.env.LIB_SECRET || "12345";

// Middleware for librarian protection
function checkSecret(req, res, next) {
    const code = req.headers["x-lib-secret"];
    if (code === SECRET_CODE) {
        next();
    } else {
        res.status(403).json({ message: "Unauthorized" });
    }
}

// PUBLIC: Get all books
app.get("/api/books", (req, res) => {
    db.all("SELECT * FROM books", [], (err, rows) => {
        if (err) return res.status(500).json(err);
        res.json(rows);
    });
});

// PUBLIC: Get version
app.get("/api/version", (req, res) => {
    const version = JSON.parse(fs.readFileSync(VERSION_FILE));
    res.json(version);
});

// LIBRARIAN: Publish update
app.post("/api/publish", checkSecret, (req, res) => {
    const current = JSON.parse(fs.readFileSync(VERSION_FILE));
    current.version += 1;
    fs.writeFileSync(VERSION_FILE, JSON.stringify(current));
    res.json({ message: "Published", version: current.version });
});
// SEARCH BOOKS
app.get("/api/search", (req, res) => {
    const q = req.query.q || "";

    db.all(
        `SELECT rowid, * FROM books
         WHERE title LIKE ?
         OR author LIKE ?
         OR classification LIKE ?`,
        [`%${q}%`, `%${q}%`, `%${q}%`],
        (err, rows) => {
            if (err) {
                res.status(500).json(err);
            } else {
                res.json(rows);
            }
        }
    );
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Server running on port " + PORT));
