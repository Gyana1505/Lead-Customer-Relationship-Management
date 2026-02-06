# CRM Backend Project

This is a backend CRM application built using **Node.js**, **Express**, and **MySQL**.  
It manages companies, users, leads, tasks, and sends task reminder notifications using cron jobs.

---

## Technologies Used

- Node.js
- Express.js
- MySQL
- node-cron
- JWT (Authentication)
- bcrypt (Password hashing)

## Features

- Role-based user management (Super Admin, Company Admin, Manager, Sales Rep)
- Company-wise multi-tenant architecture
- Lead management with status tracking
- Workflow & stage configuration
- Task management with due dates
- Automated task reminders using Cron Jobs
- Round-robin lead assignment
- Lead history & notes tracking

---
## Database Schema Overview

### Master Tables
### 1. lcrm_m_roles
- id
- role_name
- role_code
- is_active
## Data
-('Super Admin', 'SA'),
-('Company Admin', 'CA'),
-('Manager', 'MG'),
-('Sales Rep', 'SR');

### 2. lcrm_m_lead_status
- id
- status_name
- status_order
- is_final
- color_code
## Data
('New', 1, 0, '#3498db'),
('Contacted', 2, 0, '#f1c40f'),
('Qualified', 3, 0, '#9b59b6'),
('Won', 4, 1, '#2ecc71'),
('Lost', 5, 1, '#e74c3c');

### 3. lcrm_m_lead_source
- id
- source_name
- is_public
## Data
('Website'),
('Phone'),
('Referral'),
('API');

### 4. lcrm_m_task_type
- id
- type_name
## Data
('Call'),
('Email'),
('Meeting'),
('Follow-up'),
('Demo');

### Transaction Tables
### 5. lcrm_t_companies
- id
- company_name
- company_code
- email
- phone
- industry
- subscription_plan
- max_users
- is_active

### 6. lcrm_t_users
- id
- company_id
- role_id
- first_name
- email
- password
- manager_id
- is_available_for_assignment
- last_lead_assigned_at

### 7. lcrm_t_workflows
- id
- company_id
- workflow_name
- is_default

### 8. lcrm_t_workflow_stages
- id
- workflow_id
- lead_status_id
- stage_order

---

### 9. lcrm_t_leads
- id
- company_id
- first_name
- email
- source_id
- current_status_id
- assigned_to
- expected_value
- is_converted
- lead_code
- created_at

### 10. lcrm_t_lead_history
- id
- lead_id
- from_status_id
- to_status_id
- changed_by
- changed_at

### 11. lcrm_t_tasks
- id
- lead_id
- task_type_id
- title
- due_date
- due_time
- reminder_datetime
- priority
- status

### 12. lcrm_t_lead_notes
- id
- lead_id
- note_text
- created_at

### 13. lcrm_t_round_robin_tracker
- company_id
- last_assigned_user_id

## Cron Job (Task Reminder)

- Runs two times daily:
  - 9:00 AM
  - 6:00 PM
- Sends reminder for **pending tasks whose due date is tomorrow**
- Cron runs automatically when server starts

```js
cron.schedule("0 9,18 * * *", () => {
  // reminder logic
});
