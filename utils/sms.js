import "dotenv/config"

export const sendSMS = async (phone, message) => {
    try {

        const credentials = Buffer.from(
            `${process.env.SMSPOH_API_KEY}:${process.env.SMSPOH_API_SECRET}`
        ).toString("base64")

        const response = await fetch('https://v3.smspoh.com/api/rest/send',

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
            },
        )
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || "SMS sending failed");
        }

        return data;

    } catch (error) {
        console.log(error)
    }
}