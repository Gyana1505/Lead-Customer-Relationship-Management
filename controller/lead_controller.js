import TryCatch from "../middleware/trycatch_middlewares.js";
import { db } from "../db.js";
import TryCatchTransaction from "../utill/TryCatchTransaction.js";
import { selectNextRoundRobinUser } from "../utill/roundRobin.js";




function generateLeadCode() {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(100 + Math.random() * 900); // 3-digit

  return `LD-${today}-${random}`;
}

export const createManual = TryCatchTransaction(async (req, res, conn) => {
  const {
    first_name,
    email,
    source_id,
    expected_value,
    assigned_to
  } = req.body;
  if (!first_name || !email || !source_id) {
    return res.status(400).json({
      message: "first_name, email and source_id are required"
    });
  }
  let lead_code = generateLeadCode()

  const [[existingLead]] = await db.query(
    `SELECT id FROM lcrm_t_leads WHERE company_id = ? AND email = ?`,
    [req.user.company_id, email]
  );

  if (existingLead) {
    return res.status(409).json({
      message: "Lead with this email already exists for this company"
    });
  }


  const [[status]] = await db.query(
    `
    SELECT ws.lead_status_id
    FROM lcrm_t_workflows w
    JOIN lcrm_t_workflow_stages ws ON ws.workflow_id = w.id
    WHERE w.company_id = ? AND w.is_default = 1
    ORDER BY ws.stage_order
    LIMIT 1
    `,
    [req.user.company_id]
  );

  if (!status) {
    return res.status(400).json({
      message: "Default workflow not configured"
    });
  }

  let finalAssignedTo = null;

  if (assigned_to) {
    const [[user]] = await db.query(
      `
      SELECT id, role_id
      FROM lcrm_t_users
      WHERE id = ? AND company_id = ?
      `,
      [assigned_to, req.user.company_id]
    );

    if (!user) {
      return res.status(404).json({
        message: "Assigned user not found"
      });
    }


    if (user.role_id !== 4) {
      return res.status(400).json({
        message: "Only sales users can be assigned leads"
      });
    }

    finalAssignedTo = user.id;
  }


  const [lead] = await conn.query(
    `
    INSERT INTO lcrm_t_leads
    (
      company_id,
      first_name,
      email,
      source_id,
      current_status_id,
      assigned_to,
      expected_value,
      lead_code
    )
    VALUES (?, ?, ?, ?, ?, ?, ?,?)
    `,
    [
      req.user.company_id,
      first_name,
      email,
      source_id,
      status.lead_status_id,
      finalAssignedTo,
      expected_value,
      lead_code
    ]
  );
  await conn.query(
    "UPDATE lcrm_t_users SET last_lead_assigned_at=NOW() WHERE id=?",
    [finalAssignedTo]
  );
  await conn.query(
    `
      INSERT INTO lcrm_t_round_robin_tracker
      (company_id, last_assigned_user_id)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE
        last_assigned_user_id = VALUES(last_assigned_user_id)
      `,
    [req.user.company_id, finalAssignedTo]
  );

  res.status(201).json({
    message: "Lead created successfully",
    lead_id: lead.insertId
  });
});


// export const createPublic = TryCatchTransaction(async (req, res) => {
//     const { company_id, first_name, email, source_id } = req.body;

//     if (!company_id || !first_name || !email || !source_id) {
//         return res.status(400).json({ message: "Missing required fields" });
//     }
//     // if (condition) {

//     // }


//         const [[user]] = await conn.query(`
//       SELECT id
//       FROM lcrm_t_users
//       WHERE company_id=?
//       AND role_id = 4
//       AND is_available_for_assignment = 1
//       ORDER BY last_lead_assigned_at ASC, id ASC
//       LIMIT 1
//     `, [company_id]);

//         if (!user) {
//             await conn.rollback();
//             return res.status(400).json({ message: "No available sales user" });
//         }


//         const [[status]] = await conn.query(`
//       SELECT ws.lead_status_id
//       FROM lcrm_t_workflows w
//       JOIN lcrm_t_workflow_stages ws ON ws.workflow_id = w.id
//       WHERE w.company_id=? AND w.is_default=1
//       ORDER BY ws.stage_order
//       LIMIT 1
//     `, [company_id]);

//         if (!status) {
//             await conn.rollback();
//             return res.status(400).json({ message: "No default workflow configured" });
//         }

//         const [lead] = await conn.query(`
//       INSERT INTO lcrm_t_leads
//       (company_id, first_name, email, source_id, current_status_id, assigned_to)
//       VALUES (?, ?, ?, ?, ?, ?)
//     `, [
//             company_id,
//             first_name,
//             email,
//             source_id,
//             status.lead_status_id,
//             user.id
//         ]);

//         await conn.query(
//             "UPDATE lcrm_t_users SET last_lead_assigned_at = NOW() WHERE id=?",
//             [user.id]
//         );

//         await conn.commit();

//         res.status(200).json({
//             message: "Lead created and assigned via round robin",
//             lead_id: lead.insertId,
//             assigned_to: user.id
//         });


// });  


export const createPublic = TryCatchTransaction(async (req, res,conn) => {

  const { company_id, first_name, email, source_id } = req.body;

  // 1️⃣ Select next user
  const assignedUserId =
    await selectNextRoundRobinUser(company_id);
    const [[existingLead]] = await db.query(
    `SELECT id FROM lcrm_t_leads WHERE company_id = ? AND email = ?`,
    [company_id, email]
);

if (existingLead) {
    return res.status(409).json({
        message: "Lead with this email already exists for this company"
    });
}


  // 2️⃣ Insert lead
  const [lead] = await conn.query(
    `
      INSERT INTO lcrm_t_leads
      (company_id, first_name, email, source_id, current_status_id, assigned_to)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
    [
      company_id,
      first_name,
      email,
      source_id,
      1, // example status
      assignedUserId
    ]
  );

  // 3️⃣ Update round robin tracker
  await conn.query(
    `
      INSERT INTO lcrm_t_round_robin_tracker
      (company_id, last_assigned_user_id)
      VALUES (?, ?)
      ON DUPLICATE KEY UPDATE
        last_assigned_user_id = VALUES(last_assigned_user_id)
      `,
    [company_id, assignedUserId]
  );

  res.status(200).json({
    message: "Lead created and assigned via round robin",
    lead_id: lead.insertId,
    assigned_to: assignedUserId
  });
}
);


export const listOfLead = TryCatch(async (req, res) => {
  const { status_id, assigned_to } = req.query;

  let sql = `
    SELECT 
      l.id,
      l.first_name,
      l.email,
      l.expected_value,
      l.current_status_id,
      s.status_name AS status_name,

      l.assigned_to,
      u.first_name AS assigned_user_name

    FROM lcrm_t_leads l
    LEFT JOIN lcrm_m_lead_status s 
      ON s.id = l.current_status_id
    LEFT JOIN lcrm_t_users u 
      ON u.id = l.assigned_to

    WHERE l.company_id = ?
  `;
  const params = [req.user.company_id];

  if (status_id) {
    sql += " AND current_status_id=?";
    params.push(status_id);
  }

  if (assigned_to) {
    sql += " AND assigned_to=?";
    params.push(assigned_to);
  }

  const [leads] = await db.query(sql, params);
  res.status(200).json({ status: 200, leads });
})


export const changeStatus = TryCatchTransaction(async (req, res,conn) => {
  const { to_status_id } = req.body;
  const leadId = req.params.id;

  if (!to_status_id) {
    return res.status(400).json({ message: "to_status_id is required" });
  }

  const [[lead]] = await db.query(
    `SELECT assigned_to,is_converted, current_status_id 
     FROM lcrm_t_leads 
     WHERE id = ?`,
    [leadId]
  );

  if (!lead) {
    return res.status(404).json({ message: "Lead not found" });
  }
  if (lead.is_converted === 1) {
    return res.status(404).json({ message: "lead is already converted to won/lost" });
  }
  const user = req.user;


  let allowed = false;

  // Admin
  if (user.role_id === 2 || user.role_id == 3) {
    allowed = true;
  }

  if (lead.assigned_to === user.id) {
    allowed = true;
  }

  if (!allowed) {
    return res.status(403).json({
      message: "You are not allowed to change this lead status"
    });
  }

  await conn.query(
    `UPDATE lcrm_t_leads 
     SET current_status_id=? 
     WHERE id=?`,
    [to_status_id, leadId]
  );
  await conn.query(
    `INSERT INTO lcrm_t_lead_history
     (lead_id, from_status_id, to_status_id, changed_by)
     VALUES (?, ?, ?, ?)`,
    [leadId, lead.current_status_id, to_status_id, user.id]
  );

  res.json({ message: "Lead status updated successfully" });
})

export const leadAssignManualy = TryCatchTransaction(async (req, res,conn) => {
  const { assigned_to } = req.body;
  const leadId = req.params.id;

  if (![2, 3].includes(req.user.role_id)) {
    return res.status(403).json({
      message: "You are not allowed to assign leads"
    });
  }
  const [[lead]] = await db.query(
    `
    SELECT id, current_status_id
    FROM lcrm_t_leads
    WHERE id=? AND company_id=?
    `,
    [leadId, req.user.company_id]
  );

  if (!lead) {
    return res.status(404).json({
      message: "Lead not found"
    });
  }

  const [[user]] = await db.query(
    `
    SELECT id FROM lcrm_t_users
    WHERE id=? AND company_id=? AND role_id=4
    `,
    [assigned_to, req.user.company_id]
  );

  if (!user) {
    return res.status(400).json({
      message: "Invalid sales user"
    });
  }

  await conn.query(
    `
    UPDATE lcrm_t_leads
    SET assigned_to=?
    WHERE id=? AND company_id=?
    `,
    [assigned_to, leadId, req.user.company_id]
  );

  await conn.query(
    "UPDATE lcrm_t_users SET last_lead_assigned_at=NOW() WHERE id=?",
    [assigned_to]
  );

  res.json({ message: "Lead assigned manually" });
})

export const convertWon = TryCatchTransaction(async (req, res,conn) => {
  const leadId = req.params.id;
  const userId = req.user.id;
  const companyId = req.user.company_id;
  const roleId = req.user.role_id;

  const [[lead]] = await db.query(
    `
    SELECT id, assigned_to, current_status_id, is_converted
    FROM lcrm_t_leads
    WHERE id=? AND company_id=?
    `,
    [leadId, companyId]
  );

  if (!lead) {
    return res.status(404).json({ message: "Lead not found" });
  }

  if (lead.is_converted === 1) {
    return res.status(400).json({ message: "Lead already converted" });
  }


  const isAdminOrManager = roleId === 2 || roleId === 3;
  const isAssignedSales = roleId === 4 && lead.assigned_to === userId;

  if (!isAdminOrManager && !isAssignedSales) {
    return res.status(403).json({
      message: "You are not authorized to convert this lead"
    });
  }


  const [[wonStatus]] = await db.query(
    `
    SELECT id
    FROM lcrm_m_lead_status
    WHERE is_final=1 AND status_name='Won'
    `
  );

  if (!wonStatus) {
    return res.status(400).json({ message: "Won status not configured" });
  }

  await conn.query(
    `
    UPDATE lcrm_t_leads
    SET current_status_id=?, is_converted=1
    WHERE id=?
    `,
    [wonStatus.id, leadId]
  );

  await conn.query(
    `
    INSERT INTO lcrm_t_lead_history
    (lead_id, from_status_id, to_status_id, changed_by)
    VALUES (?, ?, ?, ?)
    `,
    [
      leadId,
      lead.current_status_id,
      wonStatus.id,
      userId
    ]
  );

  res.status(200).json({
    message: "Lead converted successfully (Won)",
    lead_id: leadId
  });
})


export const convertLost = TryCatchTransaction(async (req, res,conn) => {
  const leadId = req.params.id;
  const userId = req.user.id;
  const companyId = req.user.company_id;

  
  const [[lead]] = await db.query(
    `
    SELECT l.id, l.assigned_to, l.current_status_id, s.is_final
    FROM lcrm_t_leads l
    JOIN lcrm_m_lead_status s ON s.id = l.current_status_id
    WHERE l.id=? AND l.company_id=?
    `,
    [leadId, companyId]
  );

  if (!lead) {
    return res.status(404).json({ message: "Lead not found" });
  }

  if (lead.is_final === 1) {
    return res.status(400).json({
      message: "Lead already closed (Won/Lost)"
    });
  }

 
  if (
    req.user.role_id === 4 && // Sales Rep
    lead.assigned_to !== userId
  ) {
    return res.status(403).json({
      message: "You can mark only your assigned leads as Lost"
    });
  }

  const [[lostStatus]] = await db.query(
    `
    SELECT id
    FROM lcrm_m_lead_status
    WHERE is_final=1 AND status_name='Lost'
    `
  );

  if (!lostStatus) {
    return res.status(400).json({
      message: "Lost status not configured"
    });
  }

  await conn.query(
    `
    UPDATE lcrm_t_leads
    SET current_status_id=?
    WHERE id=?
    `,
    [lostStatus.id, leadId]
  );

  await conn.query(
    `
    INSERT INTO lcrm_t_lead_history
    (lead_id, from_status_id, to_status_id, changed_by)
    VALUES (?, ?, ?, ?)
    `,
    [
      leadId,
      lead.current_status_id,
      lostStatus.id,
      userId
    ]
  );

  res.status(200).json({
    message: "Lead marked as Lost",
    lead_id: leadId
  });
})