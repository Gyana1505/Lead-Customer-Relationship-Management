import TryCatch from "../middleware/trycatch_middlewares.js";
import { db } from "../db.js"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

export const createUser = TryCatch(async (req, res) => {
    const {
        first_name,
        email,
        password,
        role_id,
        manager_id,
        is_available_for_assignment
    } = req.body;
    if (req.user.role_id !== 2) {
        return res.status(403).json({ msg: "You do not have access to create user " })
    }
    const [[existingUser]] = await db.query(
        "SELECT id FROM lcrm_t_users WHERE email = ?",
        [email]
    );

    if (existingUser) {
        return res.status(409).json({ msg: "Email already exists" });
    }
    if (![2, 3, 4].includes(role_id)) {
        return res.status(401).json({ msg: "invalid role" })
    }

    const [[company]] = await db.query(
        `
    SELECT max_users,
           (SELECT COUNT(*) FROM lcrm_t_users WHERE company_id = ?) AS current_users
    FROM lcrm_t_companies
    WHERE id = ?
    `,
        [req.user.company_id, req.user.company_id]
    );

    if (!company) {
        return res.status(404).json({ msg: "Company not found" });
    }

    if (company.current_users >= company.max_users) {
        return res.status(403).json({
            msg: "User limit reached. Please upgrade your plan."
        });
    }

    const hash = await bcrypt.hash(password, 10);

    const [user] = await db.query(
        `INSERT INTO lcrm_t_users
     (company_id, role_id, first_name, email, password, manager_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
        [
            req.user.company_id,
            role_id,
            first_name,
            email,
            hash,
            manager_id || null
        ]
    );

    res.json({ message: "User created", userId: user.insertId, name: first_name, email: email });
});


export const userList = TryCatch(async (req, res) => {
    const [users] = await db.query(
        `SELECT u.id, u.first_name, u.email,r.role_name,u.is_available_for_assignment FROM lcrm_t_users u
    inner join lcrm_m_roles r on u.role_id=r.id WHERE company_id=?`,
        [req.user.company_id]
    );
    console.log(users)
    res.json(users);
})

export const updateUser = TryCatch(async (req, res) => {
    const { name, email } = req.body;
    let conditions = [];
    let params = [];

    if (name) {
        conditions.push("first_name = ?"); params.push(name);
    }
    if (email) {
        conditions.push("email = ?"); params.push(email);
    }
    if (conditions.length === 0) {
        return res.status(400).json({ message: "Nothing to update" });
    }
    let whereSQL = conditions.length > 0 ? " set " + conditions.join(",") : "";
    console.log(req.user.id)
    params.push(req.user.id)
    await db.query(
        `UPDATE lcrm_t_users ${whereSQL} WHERE id=?`, params
    );

    res.status(200).json({ status: 200, message: "User updated" });
})

export const toggleAssignment = TryCatch(async (req, res) => {
    if (![2,3].includes(req.user.role_id)) {
        return res.status(403).json({ msg: "Access denied" });
    }
    await db.query(
        "UPDATE lcrm_t_users SET is_available_for_assignment= !is_available_for_assignment WHERE id=?",
        [req.params.id]
    );

    res.status(200).json({ status: 200, message: "Assessment status updated" });
})

