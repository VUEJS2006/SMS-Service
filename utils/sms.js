import "dotenv/config"

export const sendSMS = async (phone, message) => {
    try {
        const credentials = Buffer.from(
            `${process.env.SMSPOH_API_KEY}:${process.env.SMSPOH_API_SECRET}`
        ).toString("base64");

        const response = await fetch(
            "https://v3.smspoh.com/api/rest/send",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${credentials}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    to: phone,
                    message,
                    from: process.env.SMSPOH_SENDER_ID
                })
            }
        );

        const data = await response.json();

        console.log("SMSPoh Response:", data);

        if (!response.ok || data.to === "Invalid Src Addr" || data.from) {
            throw new Error(
                data.from || data.to || data.message || "SMS sending failed"
            );
        }

        return data;

    } catch (error) {
        console.log("SMS Error:", error.message);
        throw error;
    }
};
