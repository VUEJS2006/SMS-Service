import express from "express"
import cors from "cors"
import "dotenv/config"
import db from "./config/db.js"
import cookieParser from "cookie-parser";
import userRouter from "./router/user.route.js"



const app = express()

app.use(express.json())
app.use(cookieParser());
app.use(cors())
app.get("/", (req, res) => {
    res.send("Hello SMS")
})
app.use("/auth", userRouter)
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