import TryCatch from "../middleware/trycatch_middlewares.js";
import { db } from "../db.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { sendMail } from "../utill/sendMail_middleware.js";
import TryCatchTransaction from "../utill/TryCatchTransaction.js";
export const registerCompany = TryCatchTransaction(async (req, res,conn) => {
    const {
        company_name,
        company_code,
        email,
        phone,
        industry,
        subscription_plan,
        max_users,
        admin_name,
        admin_email,
        password
    } = req.body;


    const [company] = await conn.query(
        `INSERT INTO lcrm_t_companies
       (company_name, company_code, email, phone, industry, subscription_plan, max_users)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            company_name,
            company_code,
            email,
            phone,
            industry,
            subscription_plan,
            max_users
        ]
    );

    // 2. Create admin user
    const coded = await bcrypt.hash(password, 10);

    const[adminId]=await conn.query(
        `INSERT INTO lcrm_t_users
       (company_id, role_id, first_name, email, password)
       VALUES (?, 2, ?, ?, ?)`,
        [company.insertId, admin_name, admin_email, coded]
    );

    await conn.commit();
    res.status(200).json({ message: "Company + Admin created",adminId:adminId.insertId });


})


export const loginUser = TryCatch(async (req, res) => {
    const { email, password } = req.body;

    const [[user]] = await db.query(
        "SELECT * FROM lcrm_t_users WHERE email=?",
        [email]
    );

    if (!user) return res.status(401).json({ msg: "Invalid user" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ msg: "Invalid password" });

    const token = jwt.sign(
        { userId: user.id, roleId: user.role_id },
        process.env.Jwt_Sec,
        { expiresIn: "1d" }
    );
    res.cookie("token", token, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000
    });

    res.status(200).json({
        success: true,
        message: "Login successful",
        name: user.first_name,
        email: user.email
    });
})


export const logoutUser = TryCatch(async (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: true,
        sameSite: "strict"
    });

    res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
});


export const forgetPass = TryCatch(async (req, res) => {
    const { email } = req.body;

    const [[user]] = await db.query(
        "SELECT * FROM lcrm_t_users WHERE email=?",
        [email]
    );

    if (!user) return res.status(401).json({ msg: "Invalid user" });
    const token = jwt.sign({ email }, process.env.Forgot_secret)
    const data = { email, token, name: user.first_name }

    await sendMail("reset password", data)
    res.status(200).json({
        message: "Reset Password Link is send to your mail"
    })


})


export const resetPassword = TryCatch(async (req, res) => {
    const decodedData = jwt.verify(req.query.token, process.env.Forgot_secret)
    const [[user]] = await db.query(
        "SELECT * FROM lcrm_t_users WHERE email=?",
        [decodedData.email]
    );
    if (!user)
        return res.status(404).json({
            message: "No User With this email",
        })
    const password = await bcrypt.hash(req.body.password, 10)
    db.query(`update lcrm_t_users set password=? where email=?`, [password, decodedData.email]);
    res.status(200).json({ message: "password Reset" })
})


