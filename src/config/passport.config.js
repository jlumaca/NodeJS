import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JWTStrategy, ExtractJwt } from "passport-jwt";
import bcrypt from "bcrypt";

import UserRepository from "../repositories/UserRepository.js";
const userRepository = new UserRepository();
const passportConfig = () => {

    // Estrategia LOCAL
    passport.use(
        "login",
        new LocalStrategy(
            {
                usernameField: "email",
                passwordField: "password"
            },
            async (email, password, done) => {

                try {

                    const user = await userRepository.getUserByEmail(email);

                    if (!user) {
                        return done(null, false, {
                            message: "Usuario no encontrado"
                        });
                    }

                    const passwordValid = bcrypt.compareSync(
                        password,
                        user.password
                    );

                    if (!passwordValid) {
                        return done(null, false, {
                            message: "Contraseña incorrecta"
                        });
                    }

                    return done(null, user);

                } catch (error) {
                    return done(error);
                }
            }
        )
    );


    // Estrategia JWT
    passport.use(
        "current",
        new JWTStrategy(
            {
                jwtFromRequest: ExtractJwt.fromExtractors([
                    (req) => {
                        return req?.cookies?.jwt;
                    }
                ]),
                secretOrKey: process.env.JWT_SECRET
            },
            async (jwtPayload, done) => {

                try {

                    const user = await userRepository.getUserById(jwtPayload.id);

                    if (!user) {
                        return done(null, false);
                    }

                    return done(null, user);

                } catch (error) {
                    return done(error, false);
                }
            }
        )
    );
};

export default passportConfig;