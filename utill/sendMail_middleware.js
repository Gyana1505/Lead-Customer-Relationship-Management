import { createTransport } from "nodemailer";
export const sendMail = async ( subject, data) => {
    try {
        const transport = createTransport({
            host: "smtp.gmail.com",
            port: 465,
            auth: {
                user: process.env.gmail,
                pass: process.env.password
            }

        })
        let userData = `Hello ${data.name} your resate password link is http://localhost:5000/api/auth/reset?token=${data.token}`
        await transport.sendMail({
            from: process.env.gmail,
            to: data.email,
            subject,
            text: userData
        })
        console.log(`Mail sent successfully to: ${data.email}`);
    } catch (error) {
         console.error(`failed to send mail to: ${email}`)
         console.error("Reason:", error.message)
    }
}