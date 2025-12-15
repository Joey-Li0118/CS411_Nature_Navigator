import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors());

//create DB connection
const db = await mysql.createConnection({
  host: '136.114.242.18',
  user: 'root',
  password: 'Koinonia_29.RA',
  database: 'Nature_Navigator',
  ssl: { rejectUnauthorized: false }
});

//fetch all tables
app.get('/tables', async (req, res) => {
  try {
    const [results] = await db.query('SHOW TABLES');
    const tables = results.map(row => Object.values(row)[0]);
    res.json(tables);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});


//fetch specific table data
app.get('/table/:name', async (req, res) => {
  const tableName = req.params.name;
  try {
    const [results] = await db.query(`SELECT * FROM ?? LIMIT 100`, [tableName]);
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/users', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Users');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/search", async (req, res) => {
  const { name } = req.query;
  if (!name) return res.status(400).json({ error: "Missing name parameter" });

  try {
    const [rows] = await db.query(
      `
      SELECT n.*, w.CommonName, w.ScientificName
      FROM NatureLoggings n
      JOIN WildlifeClassifications w
        ON n.WildlifeId = w.WildlifeId
      WHERE w.CommonName LIKE ?
      LIMIT 100
      `,
      [`%${name}%`]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

//search by logid
app.get("/search_logId", async (req, res) => {
  const { logId } = req.query;

  if (!logId) return res.status(400).json({ error: "Missing logId parameter" });

  try {
    const [rows] = await db.query(
      `
      SELECT *
      FROM NatureLoggings
      WHERE LogId LIKE ?
      LIMIT 100
      `,
      [`%${logId}%`]
    );

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// Create User
app.post("/register", async (req, res) => {
  const { username, password, email, phone } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  try {
    const sql = `INSERT INTO Users (UserName, Password, Email, PhoneNumber) VALUES (?, ?, ?, ?)`;
    const [result] = await db.query(sql, [username, password, email || null, phone || null]);

    res.json({ message: "User registered successfully", UserId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Registration failed. Username might already exist." });
  }
});

// User Login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  try {
    const sql = `SELECT * FROM Users WHERE UserName = ?`;
    const [rows] = await db.query(sql, [username]);

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const user = rows[0];

    if (password !== user.Password) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    res.json({ message: "Login successful", userId: user.UserId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed." });
  }
});
app.post("/createlog", async (req, res) => {
  const {
      UserId,
      ImageURL,
      Description,
      Latitude,
      Longitude,
      CommonName,     
      Year,
      Month,
      Day,
      TimeObserved,
      BuildingCode,
      DistanceKM
  } = req.body;

  try {
      const [wildlifeRows] = await db.query(
          "SELECT WildlifeId FROM WildlifeClassifications WHERE CommonName = ?",
          [CommonName]
      );

      if (wildlifeRows.length === 0) {
          return res.status(400).json({
              success: false,
              error: `Wildlife common name '${CommonName}' not found in WildlifeClassifications`
          });
      }

      const WildlifeId = wildlifeRows[0].WildlifeId;

      const sql = `
          INSERT INTO NatureLoggings 
          (UserId, ImageURL, Description, Latitude, Longitude, WildlifeId, YEAR, Month, DAY, TimeObserved, BuildingCode, DistanceKM)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

        const params = [
        UserId,
        ImageURL || null,
        Description || null,
        Latitude,
        Longitude,
        WildlifeId,
        Year || null,
        Month || null,
        Day || null,
        TimeObserved || null,
        BuildingCode || null,
        DistanceKM || null
      ];

      const [result] = await db.query(sql, params);

      return res.json({
          success: true,
          message: "Nature log created!",
          LogId: result.insertId,
          WildlifeIdUsed: WildlifeId
      });

  } catch (err) {
      console.error("Error inserting log:", err);
      res.status(500).json({
          success: false,
          error: "Database insert failed"
      });
  }
});
// edit a log
app.put("/editlog/:logId", async (req, res) => {
  const { logId } = req.params;

  const {
    UserId,
    ImageURL,
    Description,
    Latitude,
    Longitude,
    CommonName,
    Month,
    TimeObserved,
    BuildingCode,
    DistanceKM
  } = req.body;

  const Year = req.body.Year || req.body.YEAR; 
  const Day = req.body.Day || req.body.DAY;

  if (!UserId) {
    return res.status(400).json({ success: false, error: "UserId required" });
  }

  try {
   //lookup WildlifeId
    const [wildlifeRows] = await db.query(
      "SELECT WildlifeId FROM WildlifeClassifications WHERE CommonName = ?",
      [CommonName]
    );

    if (wildlifeRows.length === 0) {
      return res.status(400).json({
        success: false,
        error: `Wildlife common name '${CommonName}' not found in WildlifeClassifications`
      });
    }

    const WildlifeId = wildlifeRows[0].WildlifeId;

    const sql = `
      UPDATE NatureLoggings
      SET 
        ImageURL = ?,
        Description = ?,
        Latitude = ?,
        Longitude = ?,
        WildlifeId = ?,
        YEAR = ?,
        Month = ?,
        DAY = ?,
        TimeObserved = ?,
        BuildingCode = ?,
        DistanceKM = ?
      WHERE LogId = ? AND UserId = ?
    `;

    const params = [
      ImageURL,
      Description,
      Latitude,
      Longitude,
      WildlifeId,
      Year,  
      Month,
      Day,   
      TimeObserved,
      BuildingCode,
      DistanceKM,
      logId,
      UserId
    ];

    const [result] = await db.query(sql, params);

    if (result.affectedRows === 0) {
      return res.status(403).json({
        success: false,
        error: "Log not found or you do not have permission to edit it"
      });
    }

    return res.json({
      success: true,
      message: "Log updated successfully",
      LogId: logId,
      WildlifeIdUsed: WildlifeId
    });

  } catch (err) {
    console.error("Error updating log:", err);
    res.status(500).json({
      success: false,
      error: "Database update failed"
    });
  }
});

//Delete Nature Log
app.delete("/deletelog/:logId", async (req, res) => {
  const { logId } = req.params;
  const { userId } = req.body; 

  if (!userId) {
    return res.status(401).json({ success: false, error: "Not logged in" });
  }

  try {
    const [result] = await db.query(
      "DELETE FROM NatureLoggings WHERE LogId = ? AND UserId = ?",
      [logId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(403).json({ 
        success: false, 
        error: "Log not found or you do not have permission to delete it" 
      });
    }

    res.json({ success: true, message: "Log deleted successfully" });
  } catch (err) {
    console.error("Error deleting log:", err);
    res.status(500).json({ success: false, error: "Database error" });
  }
});

// Building Activity Report
app.post("/storedprocedure", async (req, res) => {
  const { startDate, endDate, buildingCode } = req.body;

  // Basic validation
  if (!startDate || !endDate || !buildingCode) {
    return res.status(400).json({ 
      error: "Missing parameters. Please provide startDate, endDate, and buildingCode." 
    });
  }

  try {
    const sql = `CALL ActivityReport(?, ?, ?)`;
    
    const [results] = await db.query(sql, [startDate, endDate, buildingCode]);

    if (results.length >= 2) {
      res.json({
        monthlyReport: results[0], 
        wildlifeSummary: results[1] 
      }); 
    } else {
      res.status(500).json({ error: "Stored procedure did not return two expected result sets." });
    }
  } catch (err) {
    console.error("Error calling stored procedure:", err);
    res.status(500).json({ error: "Failed to execute stored procedure: " + err.message });
  }
});

// --- NEW ROUTE ADDED HERE FOR TRANSACTION/STORED PROCEDURE ---
// Batch Context Update & Leaderboard Transaction
app.post("/update-weather-context", async (req, res) => {
  try {
    const [results] = await db.query("CALL RunColdSnapUpdate()");
    
    // Stored procedures return an array of result sets, so we take the first one
    res.json({ success: true, data: results[0] });

  } catch (err) {
    console.error("Stored Procedure transaction failed:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});
// -------------------------------------------------------------
  
app.listen(3001, () => console.log('Server running on port 3001'));
