import { register, verifyOTP, login } from "../controller/user.service.js";
import express from "express"

const router = express.Router()

router.post('/sms-register', register);
router.post('sms-login', login);
router.post('/sms-verify-otp', verifyOTP)

export default router;