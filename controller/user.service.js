
import db from "../config/db.js"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken";
import { sendSMS } from "../utils/sms.js";
import { randomInt } from "crypto";



export const register = async (req, res) => {
    try {
        const { username, phone, password } = req.body;

        if (!username || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (!/^09\d{7,9}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Invalid phone number"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters"
            });
        }

        const [checkUser] = await db.query(
            "SELECT id FROM users WHERE phone = ?",
            [phone]
        );

        if (checkUser.length > 0) {
            return res.status(400).json({
                success: false,
                message: "User already exists"
            });
        }

        const otp = randomInt(100000, 1000000).toString();

        const otpHash = await bcrypt.hash(otp, 10);
        const passwordHash = await bcrypt.hash(password, 10);

        const expiredAt = new Date(
            Date.now() + 5 * 60 * 1000
        );

        await db.query(
            `INSERT INTO otp_verifications
            (username, phone, password_hash, otp_hash, expires_at, attempts)
            VALUES (?, ?, ?, ?, ?, 0)
            ON DUPLICATE KEY UPDATE
            username = VALUES(username),
            password_hash = VALUES(password_hash),
            otp_hash = VALUES(otp_hash),
            expires_at = VALUES(expires_at),
            attempts = 0`,
            [
                username,
                phone,
                passwordHash,
                otpHash,
                expiredAt
            ]
        );

        try {
            const smsResult = await sendSMS(
                phone,
                `Your Bagan360 OTP is ${otp}. Valid for 5 minutes.`
            );

            console.log("SMS Result:", smsResult);

        } catch (error) {
            console.log("SMS Error:", error.message);

            await db.query(
                "DELETE FROM otp_verifications WHERE phone = ? AND otp_hash = ?",
                [phone, otpHash]
            );

            return res.status(500).json({
                success: false,
                message: "OTP SMS sending failed"
            });
        }

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully"
        });

    } catch (error) {
        console.log("Register Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Server Error"
        });
    }
};


export const verifyOTP = async (req, res) => {
    try {
        let connection;

        const { phone, otp } = req.body;
        if (!phone || !otp) {
            return register.status(400).json({
                message: "All field are required",
                success: false
            })
        }
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [otpData] = await connection.query(
            `
            SELECT * FROM otp_verifications WHERE phone = ? FOR UPDATE 
            `,
            [
                phone
            ]
        )
        if (otpData.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "OTP not found"
            });
        }
        const data = otpData[0]
        if (new Date(data.expires_at).getTime() <= Date.now()) {
            await connection.query(
                "DELETE FROM otp_verifications WHERE phone = ?",
                [phone]
            );
            await connection.commit()
            return res.status(400).json({
                success: false,
                message: "OTP Expired"
            });
        }
        if (data.attempts >= 10) {
            await connection.rollback();
            return res.status(429).json({
                success: false,
                message: "Too many attempts. Request a new OTP."
            });

        }

        const isMatch = await bcrypt.compare(String(otp), data.otp_hash);
        if (!isMatch) {
            await connection.query(`UPDATE otp_verifications
                SET attempts = attempts + 1
                WHERE phone = ?`, [phone]);

            await connection.commit();
            return res.status(400).json({
                success: false,
                message: "Invalid OTP"
            });
        }
        await connection.query(
            `INSERT INTO users
            (username, phone, password)
            VALUES (?, ?, ?)`,
            [
                data.username,
                data.phone,
                data.password_hash
            ]
        );
        await connection.query(
            "DELETE FROM otp_verifications WHERE phone = ?",
            [phone]
        );
        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Register Successfully"
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Server Error"
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
}

export const login = async (req, res) => {
    try {


        const { phone, password } = req.body;
        if (!phone || !password) {
            return res.status(400).json({
                message: "All field are required",
                success: false
            })
        }

        const [checkUser] = await db.query("SELECT * FROM users WHERE phone = ?", [phone]);
        if (checkUser.length === 0) {
            return res.status(404).json({
                message: "user not found!",
                success: false
            })
        }

        const user = checkUser[0];

        const isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            return res.status(400).json({
                message: "password in correct!",
                success: false
            })
        }

        const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })
        return res.status(200).json({
            success: true,
            message: "Login Successfully",
            token,
            user: {
                id: user.id,
                username: user.username,
                phone: user.phone
            }
        });
    } catch (error) {
        console.log(error)
    }
}