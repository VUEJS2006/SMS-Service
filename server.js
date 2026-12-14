import express from "express"
import cors from "cors"
import "dotenv"
import db from "./config/db.js"


const app = express()

app.use(express.json())
app.use(cors())
app.get("/", (req, res) => {
    res.send("Hello SMS")
})
try {
    const conn = await db.getConnection();
    console.log("DB is connected");
    conn.release();

} catch (err) {
    console.log("Fail", err);
}
const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
    console.log(`Server is Connection on SMS 1457f4ab-99a5-4c2c-aeea-748e2e20c059...`);
})