import TryCatch from "../middleware/trycatch_middlewares.js";
import { db } from "../db.js";

export const createTask = TryCatch(async (req, res) => {
    const {
        lead_id,
        task_type_id,
        title,
        due_date,
        due_time,
        reminder_datetime,
        priority
    } = req.body;

    const [[lead]] = await db.query(
        `
    SELECT l.assigned_to, s.is_final
    FROM lcrm_t_leads l
    JOIN lcrm_m_lead_status s ON s.id = l.current_status_id
    WHERE l.id=? AND l.company_id=?
    `,
        [lead_id, req.user.company_id]
    );

    if (!lead) {
        return res.status(404).json({ message: "Lead not found" });
    }


    if (lead.is_final === 1) {
        return res.status(400).json({
            message: "Cannot create tasks for closed leads (Won/Lost)"
        });
    }

    if (req.user.role_id === 4 && lead.assigned_to !== req.user.id) {
        return res.status(403).json({
            message: "You can create tasks only for your assigned leads"
        });
    }

    await db.query(
        `
    INSERT INTO lcrm_t_tasks
    (
      lead_id,
      task_type_id,
      title,
      due_date,
      due_time,
      reminder_datetime,
      priority
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
        [
            lead_id,
            task_type_id,
            title,
            due_date,
            due_time,
            reminder_datetime,
            priority
        ]
    );

    res.status(201).json({
        message: "Task created successfully"
    });
})

export const mytask = TryCatch(async (req, res) => {
    const [tasks] = await db.query(`
    SELECT t.*
    FROM lcrm_t_tasks t
    JOIN lcrm_t_leads l ON l.id=t.lead_id
    WHERE l.assigned_to=?
  `, [req.user.id]);
    if (tasks.length === 0) {
        return res.status(200).json({ msg: "no task for this user" })
    }

    res.status(200).json(tasks);
})

export const todayTask = TryCatch(async (req, res) => {
    const companyId = req.user.company_id;

    const [tasks] = await db.query(
        `
    SELECT 
      t.id,
      t.title,
      DATE_FORMAT(t.due_date, '%Y-%m-%d'),
      t.due_time,
      t.priority,
      t.status,

      l.id AS lead_id,
      l.first_name AS lead_name,

      u.id AS user_id,
      u.first_name AS assigned_user_name

    FROM lcrm_t_tasks t
    JOIN lcrm_t_leads l ON t.lead_id = l.id
    LEFT JOIN lcrm_t_users u ON l.assigned_to = u.id

    WHERE 
      l.company_id = ?
      AND t.due_date = CURDATE()
    `,
        [companyId]
    );

    res.status(200).json({
        status: 200,
        tasks
    });
})

export const overDue = TryCatch(async (req, res) => {
    const companyId = req.user.company_id;

    const [tasks] = await db.query(
        `
    SELECT 
      t.*,
      l.first_name AS lead_name
    FROM lcrm_t_tasks t
    JOIN lcrm_t_leads l ON t.lead_id = l.id
    WHERE 
      l.company_id = ?
      AND t.status = 'Pending'
      AND t.due_date < CURDATE()
    ORDER BY t.due_date ASC
    `,
        [companyId]
    );

    res.status(200).json({
        status: 200,
        tasks
    });
})

export const markComplite = TryCatch(async (req, res) => {
    const taskId = req.params.id;
    const userId = req.user.id;
    const companyId = req.user.company_id;
    const roleId = req.user.role_id;

    const [[task]] = await db.query(
        `
    SELECT 
      t.id,
      l.assigned_to,
      l.company_id
    FROM lcrm_t_tasks t
    JOIN lcrm_t_leads l ON t.lead_id = l.id
    WHERE t.id = ?
    `,
        [taskId]
    );

    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    if (task.company_id !== companyId) {
        return res.status(403).json({ message: "Access denied" });
    }

    const isAdminOrManager = roleId === 2 || roleId === 3;
    const isOwner = task.assigned_to === userId;

    if (!isAdminOrManager && !isOwner) {
        return res.status(403).json({
            message: "You are not allowed to complete this task"
        });
    }

    await db.query(
        "UPDATE lcrm_t_tasks SET status='Completed' WHERE id=?",
        [taskId]
    );

    res.status(200).json({ message: "Task completed successfully" });
})