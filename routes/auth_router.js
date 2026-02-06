import express, { Router } from "express"
import { forgetPass, loginUser, logoutUser, registerCompany, resetPassword } from "../controller/auth_controller.js"
import { isSuper } from "../middleware/isSuperAdmin.js"
import { isAuth } from "../middleware/isAuth_middleware.js"

const rout=express.Router()
rout.post("/company/register",isAuth,isSuper,registerCompany)
rout.post("/login",loginUser)
rout.post("/logout",logoutUser)
rout.post("/forget",forgetPass)
rout.post("/reset",resetPassword)

export default rout