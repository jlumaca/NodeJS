import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD
    }
});

console.log("MAIL_USER:", process.env.MAIL_USER);
console.log("Password cargada:", Boolean(process.env.MAIL_PASSWORD));
console.log("Longitud:", process.env.MAIL_PASSWORD?.length);

transporter.verify()
    .then(() => {
        console.log("Gmail SMTP autenticado correctamente");
    })
    .catch((error) => {
        console.error("Error SMTP:", error.message);
    });

export default transporter;