import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser"
import "./utill/reminder.js"

dotenv.config()

const app=express()
app.use(express.json())
app.use(cookieParser())
const Port=process.env.port
import authRouter from "./routes/auth_router.js"
import userRouter from "./routes/user_router.js"
import workflowRouter from "./routes/workflow_router.js"
import leadRouter from "./routes/lead_router.js"
import taskRouter from "./routes/task_router.js"
import analyticRouter from "./routes/analytics_router.js"

app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)
app.use("/api/workflow",workflowRouter)
app.use("/api/lead",leadRouter)
app.use("/api/task",taskRouter)
app.use("/api/analytic",analyticRouter)
app.listen(Port,()=>{
    console.log(`server running at ${Port} `)
})