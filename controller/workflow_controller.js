import TryCatch from "../middleware/trycatch_middlewares.js";
import { db } from "../db.js";
import TryCatchTransaction from "../utill/TryCatchTransaction.js";

export const addWorkflow = TryCatchTransaction(async (req, res,conn) => {
    const { workflow_name, lead_status_ids } = req.body;

    const [wf] = await conn.query(
        `INSERT INTO lcrm_t_workflows (company_id, workflow_name)
     VALUES (?, ?)`,
        [req.user.company_id, workflow_name]
    );

    for (let i = 0; i < lead_status_ids.length; i++) {
        await conn.query(
            `INSERT INTO lcrm_t_workflow_stages
       (workflow_id, lead_status_id, stage_order)
       VALUES (?, ?, ?)`,
            [wf.insertId, lead_status_ids[i], i + 1]
        );
    }

    res.json({ message: "Workflow created" });
})



export const workflowList = TryCatch(async (req, res) => {
    if (![2,3].includes(req.user.role_id)) {
        return res.status(403).json({ msg: "Access denied" });
    }
    const [workflows] = await db.query(
        `SELECT w.id,c.company_name,w.workflow_name,w.is_default FROM lcrm_t_workflows w inner join 
        lcrm_t_companies c on w.company_id=c.id WHERE company_id=?`,
        [req.user.company_id]
    );

    res.status(200).json({status:200,workflows});
})

export const setDefault=TryCatch(async(req,res)=>{
    await db.query(
    "UPDATE lcrm_t_workflows SET is_default=0 WHERE company_id=?",
    [req.user.companyId]
  );

  const [result]=await db.query(
    "UPDATE lcrm_t_workflows SET is_default=1 WHERE id=?",
    [req.params.id]
  );
  if (result.affectedRows === 0) {
  return res.status(404).json({
    message: "Workflow not found"
  });
}

  res.status(200).json({ message: "Default workflow set" });
})