import cron from "node-cron";
import { db } from "../db.js";

cron.schedule("0 9,18 * * *", async () => {
  try {
    const hour = new Date().getHours();
    const type = hour === 9 ? "MORNING" : "EVENING";

    console.log(`⏰ ${type} reminder cron running`);

    const [tasks] = await db.query(`
      SELECT id, title
      FROM lcrm_t_tasks
      WHERE status = 'Pending'
        AND reminder_datetime >= CURDATE()
        AND reminder_datetime < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
    `);

    for (const task of tasks) {
      console.log(`🔔 ${type} Reminder: ${task.title}`);
    }

  } catch (err) {
    console.error("❌ Cron error:", err.message);
  }
});
