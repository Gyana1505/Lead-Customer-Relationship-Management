import express from "express"
import { isAuth } from "../middleware/isAuth_middleware.js"
import { createTask, markComplite, mytask, overDue, todayTask } from "../controller/task_controller.js"

const rout=express.Router()
rout.post("/create",isAuth,createTask)
rout.get("/mytask",isAuth,mytask)
rout.get("/todayTask",isAuth,todayTask)
rout.get("/overdue",isAuth,overDue)
rout.put("/complite/:id",isAuth,markComplite)

export default rout