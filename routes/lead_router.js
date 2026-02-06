import express from "express"
import { changeStatus, convertLost, convertWon, createManual, createPublic, listOfLead } from "../controller/lead_controller.js"
import { isAuth } from "../middleware/isAuth_middleware.js"
import { leadAssignManualy } from "../controller/lead_controller.js"
import { isAdmin } from "../middleware/admin_middleware.js"

const rout=express.Router()
rout.post("/create-manually",isAuth,isAdmin,createManual)
rout.post("/public-create",createPublic)
rout.get("/list",isAuth,isAdmin,listOfLead)
rout.put("/change/:id",isAuth,changeStatus)
rout.put("/assignManual/:id",isAuth,leadAssignManualy)
rout.put("/win/:id",isAuth,convertWon)
rout.put("/lost/:id",isAuth,convertLost)
export default rout