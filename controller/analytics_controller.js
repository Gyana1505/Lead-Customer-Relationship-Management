import TryCatch from "../middleware/trycatch_middlewares.js";
import { db } from "../db.js";


export const leadweeklyComparision=TryCatch(async(req,res)=>{
  const [rows] = await db.query(`
    SELECT 
      YEARWEEK(created_at) AS week,
      COUNT(*) AS lead_count
    FROM lcrm_t_leads
    WHERE company_id=?
      AND created_at >= DATE_SUB(CURDATE(), INTERVAL 4 WEEK)
    GROUP BY YEARWEEK(created_at)
    ORDER BY week
  `, [req.user.company_id]);

  res.json(rows);

})
export const leadConvertion = TryCatch(async (req, res) => {
    const [[result]] = await db.query(`
    SELECT 
      COUNT(*) AS total_leads,
      SUM(CASE WHEN is_converted=1 THEN 1 ELSE 0 END) AS converted_leads,
      ROUND(
        (SUM(CASE WHEN is_converted=1 THEN 1 ELSE 0 END) / COUNT(*)) * 100,
        2
      ) AS conversion_percentage
    FROM lcrm_t_leads
    WHERE company_id=?
  `, [req.user.company_id]);

    res.status(200).json(result);
})

export const leadFromSourse = TryCatch(async (req, res) => {
    const [rows] = await db.query(`
    SELECT 
      s.source_name,
      COUNT(l.id) AS total_leads
    FROM lcrm_t_leads l
    JOIN lcrm_m_lead_source s ON s.id = l.source_id
    WHERE l.company_id=?
    GROUP BY s.source_name
  `, [req.user.company_id]);
  if(rows.length===0){
    return res.json({msg:"no lead create for this company"})
  }

    res.json(rows);
})

export const leadStatusWise=TryCatch(async(req,res)=>{
     const [rows] = await db.query(`
    SELECT 
      st.status_name,
      COUNT(l.id) AS total_leads
    FROM lcrm_t_leads l
    JOIN lcrm_m_lead_status st ON st.id = l.current_status_id
    WHERE l.company_id=?
    GROUP BY st.status_name
  `, [req.user.company_id]);

  res.json(rows);
})

export const userPerformance=TryCatch(async(req,res)=>{
     const [rows] = await db.query(`
    SELECT 
      u.first_name AS sales_rep,
      COUNT(l.id) AS total_leads,
      SUM(CASE WHEN l.is_converted=1 THEN 1 ELSE 0 END) AS converted_leads
    FROM lcrm_t_users u
    LEFT JOIN lcrm_t_leads l ON l.assigned_to = u.id
    WHERE u.company_id=? and u.role_id=4
    GROUP BY u.id
  `, [req.user.company_id]);

  res.json(rows);
})

export const avgConversionTime=TryCatch(async(req,res)=>{
    const [[result]] = await db.query(`
    SELECT 
      ROUND(AVG(DATEDIFF(h.changed_at, l.created_at)), 2) AS avg_days_to_convert
    FROM lcrm_t_leads l
    JOIN lcrm_t_lead_history h ON h.lead_id = l.id
    WHERE l.company_id=?
      AND h.to_status_id = (
        SELECT id FROM lcrm_m_lead_status WHERE status_name='Won'
      )
  `, [req.user.company_id]);

  res.json(result);
})