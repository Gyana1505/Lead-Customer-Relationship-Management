import express from "express"
import { isAuth } from "../middleware/isAuth_middleware.js"
import { avgConversionTime, leadConvertion, leadFromSourse, leadStatusWise, leadweeklyComparision, userPerformance } from "../controller/analytics_controller.js"
const rout=express.Router()
rout.get("/lead-conversion",isAuth,leadConvertion)
rout.get("/lead-source",isAuth,leadFromSourse)
rout.get("/lead-status",isAuth,leadStatusWise)
rout.get("/user-performance",isAuth,userPerformance)
rout.get("/avg-convertion",isAuth,avgConversionTime)
rout.get("/weekly-comparison",isAuth,leadweeklyComparision)
export default rout