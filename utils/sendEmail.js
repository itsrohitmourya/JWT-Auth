import nodemailer from 'nodemailer'

async function sendEmail(sub, msg, userEmail, route) {
    const transporter = nodemailer.createTransport({
        host : process.env.MAILTRAP_HOST,
        port: process.env.MAILTRAP_PORT,
        secure:false,
        auth : {
            user:process.env.MAILTRAP_USERNAME,
            pass : process.env.MAILTRAP_PASSWORD
        }
    })


    const mailOption = {
        from : process.env.MAIlTRAP_SENDERMAIL,
        to:userEmail,
        subject: sub,
        text : `${msg}: ${process.env.BASE_URL}/${route}`,
    }

    await transporter.sendMail(mailOption)
}

export default sendEmail