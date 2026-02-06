import { db } from "../db.js";

export const selectNextRoundRobinUser = async (company_id) => {
  const [trackerRows] = await db.query(
    `
    SELECT last_assigned_user_id
    FROM lcrm_t_round_robin_tracker
    WHERE company_id = ?
    FOR UPDATE
    `,
    [company_id]
  );

  const lastUserId = trackerRows[0]?.last_assigned_user_id || 0;

  // Try to get next user
  const [rows] = await db.query(
    `
    SELECT id
    FROM lcrm_t_users
    WHERE company_id = ?
      AND role_id = 4
      AND is_available_for_assignment = 1
      AND id > ?
    ORDER BY id ASC
    LIMIT 1
    `,
    [company_id, lastUserId]
  );

  let user = rows[0];

  // Wrap around
  if (!user) {
    const [rowsWrap] = await db.query(
      `
      SELECT id
      FROM lcrm_t_users
      WHERE company_id = ?
        AND role_id = 4
        AND is_available_for_assignment = 1
      ORDER BY id ASC
      LIMIT 1
      `,
      [company_id]
    );
    user = rowsWrap[0];

    if (!user) {
      throw new Error("No available sales user for assignment");
    }
  }

  console.log(user); // now this will log { id: 5 } for example
  return user.id;
};
