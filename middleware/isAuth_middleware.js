import TryCatch from "./trycatch_middlewares.js";
import jwt from "jsonwebtoken"
import { db } from "../db.js";
export const isAuth = TryCatch(async (req, res,next) => {
    const token = req.cookies.token;

    if (!token)
        return res.status(403).json({
            message: "Unauthorize",
        })
    const decodedData = jwt.verify(token, process.env.Jwt_Sec)
     const [[user]] = await db.query(
            "SELECT * FROM lcrm_t_users WHERE id=?",
            [decodedData.userId]
        );

    req.user = user
    next()
})