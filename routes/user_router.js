import express, { Router } from "express"
import { createUser, toggleAssignment, updateUser, userList } from "../controller/user_controller.js"
import { isAuth } from "../middleware/isAuth_middleware.js"
import { isAdmin } from "../middleware/admin_middleware.js"
const rout=express.Router()
rout.post("/create",isAuth,createUser)
rout.get("/list",isAuth,isAdmin,userList)
rout.put("/update",isAuth,updateUser)
rout.put("/toggle/:id",isAuth,toggleAssignment)
export default rout