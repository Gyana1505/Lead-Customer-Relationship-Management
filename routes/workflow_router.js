import express from "express"
import { isAuth } from "../middleware/isAuth_middleware.js"
import { isAdmin } from "../middleware/admin_middleware.js"
import { addWorkflow, setDefault, workflowList } from "../controller/workflow_controller.js"

const rout=express.Router()
rout.post("/create",isAuth,isAdmin,addWorkflow)
rout.get("/list",isAuth,workflowList)
rout.put("/setdef/:id",isAuth,isAdmin,setDefault)
export default rout