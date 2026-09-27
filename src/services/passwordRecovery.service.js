import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

import transporter from "../config/mailing.config.js";
import UserRepository from "../repositories/UserRepository.js";

class PasswordRecoveryService {

    constructor() {
        this.userRepository = new UserRepository();
    }

    async sendRecoveryEmail(email) {

        const user =
            await this.userRepository.getUserByEmail(email);

        if (!user) {
            return;
        }

        const token = jwt.sign(
            {
                id: user._id,
                purpose: "password-reset"
            },
            process.env.RESET_PASSWORD_SECRET,
            {
                expiresIn: "1h"
            }
        );

        const resetLink =
            `${process.env.BASE_URL}/reset-password?token=${token}`;

        await transporter.sendMail({
            from: process.env.MAIL_USER,
            to: user.email,
            subject: "Restablecer contraseña",
            html: `
                <h2>Recuperación de contraseña</h2>

                <p>
                    Recibimos una solicitud para restablecer
                    tu contraseña.
                </p>

                <p>
                    El siguiente enlace será válido durante
                    una hora.
                </p>

                <a
                    href="${resetLink}"
                    style="
                        display:inline-block;
                        padding:12px 20px;
                        background:#0d6efd;
                        color:white;
                        text-decoration:none;
                        border-radius:5px;
                    "
                >
                    Restablecer contraseña
                </a>

                <p>
                    Si no solicitaste este cambio,
                    podés ignorar este correo.
                </p>
            `
        });
    }

    async resetPassword(token, newPassword) {

        let payload;

        try {

            payload = jwt.verify(
                token,
                process.env.RESET_PASSWORD_SECRET
            );

        } catch {
            throw new Error(
                "El enlace es inválido o ha expirado"
            );
        }

        if (payload.purpose !== "password-reset") {
            throw new Error(
                "Token de recuperación inválido"
            );
        }

        const user =
            await this.userRepository.getUserById(payload.id);

        if (!user) {
            throw new Error("Usuario no encontrado");
        }

        const samePassword = bcrypt.compareSync(
            newPassword,
            user.password
        );

        if (samePassword) {
            throw new Error(
                "La nueva contraseña no puede ser igual a la anterior"
            );
        }

        const hashedPassword = bcrypt.hashSync(
            newPassword,
            bcrypt.genSaltSync(10)
        );

        await this.userRepository.updateUser(
            user._id,
            {
                password: hashedPassword
            }
        );
    }
}

export default PasswordRecoveryService;