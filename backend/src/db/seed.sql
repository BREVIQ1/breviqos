-- BreviqOS Seed Data
-- All dates are dynamic (relative to NOW()) so the data is always current
-- Passwords are all: Password123!
-- Hash: $2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG

-- USERS
INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES
  ('a0000001-0000-0000-0000-000000000001', 'admin@breviq.ai',     '$2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG', 'Breviq', 'Admin',   'PARTNER'),
  ('a0000001-0000-0000-0000-000000000002', 'pm@breviq.ai',        '$2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG', 'Breviq', 'PM',      'PROJECT_MANAGER'),
  ('a0000001-0000-0000-0000-000000000003', 'patterns@breviq.ai',  '$2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG', 'Breviq', 'Patterns','CONSULTANT'),
  ('a0000001-0000-0000-0000-000000000004', 'prom@breviq.ai',      '$2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG', 'Breviq', 'Prom',    'CONSULTANT'),
  ('a0000001-0000-0000-0000-000000000005', 'finance@breviq.ai',   '$2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG', 'Breviq', 'Finance', 'FINANCE_ADMIN'),
  ('a0000001-0000-0000-0000-000000000006', 'client@breviq.ai',    '$2b$12$OJ3u2lj.3/XrfC7luSwHxe85vyu1adelXa2ORKtO1MhP0XL/G4aWG', 'Breviq', 'Client',  'CLIENT');

-- CLIENTS
INSERT INTO clients (id, name, industry, contact_name, contact_email, billing_rate_default) VALUES
  ('c0000001-0000-0000-0000-000000000001', 'Acme Corp',       'Technology',  'Breviq Client', 'client@breviq.ai',    150.00),
  ('c0000001-0000-0000-0000-000000000002', 'Nexus Ventures',  'Finance',     'Breviq Prom',   'prom@breviq.ai',      175.00);

-- PROJECTS
INSERT INTO projects (id, name, description, client_id, status, start_date, end_date, deadline, budget_total, billing_type, owner_id, created_by) VALUES
  ('b0000001-0000-0000-0000-000000000001',
   'Digital Transformation Roadmap',
   'End-to-end digital transformation strategy and implementation roadmap covering cloud migration, process automation, and change management.',
   'c0000001-0000-0000-0000-000000000001', 'ACTIVE',
   (NOW() - INTERVAL '90 days')::DATE,
   (NOW() + INTERVAL '180 days')::DATE,
   (NOW() + INTERVAL '180 days')::DATE,
   120000.00, 'TIME_AND_MATERIALS',
   'a0000001-0000-0000-0000-000000000002',
   'a0000001-0000-0000-0000-000000000001'),
  ('b0000001-0000-0000-0000-000000000002',
   'Market Entry Strategy',
   'Comprehensive market analysis and entry strategy for expansion into the APAC region.',
   'c0000001-0000-0000-0000-000000000002', 'PLANNING',
   (NOW() + INTERVAL '14 days')::DATE,
   (NOW() + INTERVAL '120 days')::DATE,
   (NOW() + INTERVAL '120 days')::DATE,
   45000.00, 'FIXED',
   'a0000001-0000-0000-0000-000000000002',
   'a0000001-0000-0000-0000-000000000001');

-- PROJECT MEMBERS
INSERT INTO project_members (project_id, user_id, role_on_project, billing_rate) VALUES
  ('b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000002', 'LEAD',   160.00),
  ('b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000003', 'MEMBER', 130.00),
  ('b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000004', 'MEMBER', 130.00),
  ('b0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000002', 'LEAD',   160.00),
  ('b0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000003', 'MEMBER', 130.00);

-- EPICS
INSERT INTO epics (id, project_id, title, description, color, status, order_index) VALUES
  ('e0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'Cloud Infrastructure', 'AWS migration and infrastructure setup', '#6366F1', 'IN_PROGRESS', 1),
  ('e0000001-0000-0000-0000-000000000002', 'b0000001-0000-0000-0000-000000000001', 'Process Automation',   'RPA and workflow automation',          '#10B981', 'TODO',        2),
  ('e0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', 'Change Management',    'Training and adoption program',         '#F59E0B', 'TODO',        3);

-- SPRINTS
INSERT INTO sprints (id, project_id, name, goal, start_date, end_date, status, velocity_planned, velocity_achieved) VALUES
  ('d0000001-0000-0000-0000-000000000001',
   'b0000001-0000-0000-0000-000000000001',
   'Sprint 1 — Foundation',
   'Set up core cloud infrastructure and complete initial assessment',
   (NOW() - INTERVAL '60 days')::DATE,
   (NOW() - INTERVAL '46 days')::DATE,
   'COMPLETED', 34, 28),
  ('d0000001-0000-0000-0000-000000000002',
   'b0000001-0000-0000-0000-000000000001',
   'Sprint 2 — Migration Phase 1',
   'Migrate first 3 services to cloud and document findings',
   (NOW() - INTERVAL '10 days')::DATE,
   (NOW() + INTERVAL '4 days')::DATE,
   'ACTIVE', 40, 0);

-- TASKS (Sprint 1 - Completed)
INSERT INTO tasks (id, project_id, sprint_id, epic_id, title, status, priority, type, story_points, assignee_id, reporter_id, estimated_hours, order_index) VALUES
  ('f0000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'e0000001-0000-0000-0000-000000000001', 'AWS account setup and IAM configuration',  'DONE', 'HIGH',     'TASK',  5,  'a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000002', 8.0,  1),
  ('f0000001-0000-0000-0000-000000000002', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'e0000001-0000-0000-0000-000000000001', 'VPC and networking architecture design',   'DONE', 'HIGH',     'STORY', 8,  'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 16.0, 2),
  ('f0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'e0000001-0000-0000-0000-000000000001', 'Current state infrastructure audit',       'DONE', 'CRITICAL', 'TASK',  8,  'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 20.0, 3),
  ('f0000001-0000-0000-0000-000000000004', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'e0000001-0000-0000-0000-000000000001', 'Security baseline assessment',             'DONE', 'HIGH',     'TASK',  5,  'a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000002', 12.0, 4),
  ('f0000001-0000-0000-0000-000000000005', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'e0000001-0000-0000-0000-000000000001', 'Cost estimation and budget allocation',    'DONE', 'MEDIUM',   'TASK',  3,  'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 6.0,  5),
  ('f0000001-0000-0000-0000-000000000006', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000001', 'e0000001-0000-0000-0000-000000000002', 'Process mapping workshops',                'DONE', 'MEDIUM',   'STORY', 5,  'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 10.0, 6);

-- TASKS (Sprint 2 - Active, various statuses)
INSERT INTO tasks (id, project_id, sprint_id, epic_id, title, status, priority, type, story_points, assignee_id, reporter_id, estimated_hours, due_date, order_index) VALUES
  ('f0000001-0000-0000-0000-000000000007', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000002', 'e0000001-0000-0000-0000-000000000001', 'Migrate authentication service to EKS',           'IN_PROGRESS', 'CRITICAL', 'STORY', 13, 'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 24.0, (NOW() + INTERVAL '3 days')::DATE, 1),
  ('f0000001-0000-0000-0000-000000000008', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000002', 'e0000001-0000-0000-0000-000000000001', 'CI/CD pipeline setup for cloud deployments',      'IN_REVIEW',   'HIGH',     'TASK',  8,  'a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000002', 16.0, (NOW() + INTERVAL '2 days')::DATE, 2),
  ('f0000001-0000-0000-0000-000000000009', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000002', 'e0000001-0000-0000-0000-000000000001', 'Database migration scripts for user service',     'TODO',        'HIGH',     'TASK',  5,  'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 10.0, (NOW() + INTERVAL '4 days')::DATE, 3),
  ('f0000001-0000-0000-0000-000000000010', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000002', 'e0000001-0000-0000-0000-000000000002', 'RPA tool evaluation and PoC',                     'TODO',        'MEDIUM',   'SPIKE', 5,  'a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000002', 8.0,  (NOW() + INTERVAL '4 days')::DATE, 4),
  ('f0000001-0000-0000-0000-000000000011', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000002', 'e0000001-0000-0000-0000-000000000001', 'Load balancer configuration and SSL termination', 'BLOCKED',     'HIGH',     'TASK',  5,  'a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000002', 8.0,  (NOW() + INTERVAL '3 days')::DATE, 5),
  ('f0000001-0000-0000-0000-000000000012', 'b0000001-0000-0000-0000-000000000001', 'd0000001-0000-0000-0000-000000000002', 'e0000001-0000-0000-0000-000000000003', 'Stakeholder communication plan',                  'IN_PROGRESS', 'MEDIUM',   'TASK',  3,  'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000002', 6.0,  (NOW() + INTERVAL '4 days')::DATE, 6);

-- BACKLOG TASKS
INSERT INTO tasks (id, project_id, sprint_id, epic_id, title, status, priority, type, story_points, reporter_id, order_index) VALUES
  ('f0000001-0000-0000-0000-000000000013', 'b0000001-0000-0000-0000-000000000001', NULL, 'e0000001-0000-0000-0000-000000000002', 'Automate invoice processing workflow', 'BACKLOG', 'MEDIUM', 'STORY', 8,  'a0000001-0000-0000-0000-000000000002', 1),
  ('f0000001-0000-0000-0000-000000000014', 'b0000001-0000-0000-0000-000000000001', NULL, 'e0000001-0000-0000-0000-000000000003', 'Training program design for 200 staff','BACKLOG', 'LOW',    'STORY', 13, 'a0000001-0000-0000-0000-000000000002', 2);

-- TASK COMMENTS
INSERT INTO task_comments (task_id, author_id, body, is_internal) VALUES
  ('f0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000003', 'Started working on the Kubernetes manifests. EKS cluster is provisioned.', TRUE),
  ('f0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000002', 'Great progress. Make sure to document the rollback procedure before moving to IN_REVIEW.', TRUE),
  ('f0000001-0000-0000-0000-000000000008', 'a0000001-0000-0000-0000-000000000004', 'Pipeline is set up with GitHub Actions. Waiting for review from James.', TRUE),
  ('f0000001-0000-0000-0000-000000000011', 'a0000001-0000-0000-0000-000000000004', 'BLOCKED: Waiting on network team to provision the static IPs. Ticket #NET-442 raised.', TRUE);

-- TIME LOGS
INSERT INTO time_logs (task_id, user_id, project_id, date, hours, description, is_billable, approved_by, approved_at) VALUES
  ('f0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000004', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '60 days')::DATE, 4.0, 'AWS account setup',        TRUE, 'a0000001-0000-0000-0000-000000000002', NOW() - INTERVAL '58 days'),
  ('f0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000004', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '59 days')::DATE, 4.0, 'IAM roles and policies',   TRUE, 'a0000001-0000-0000-0000-000000000002', NOW() - INTERVAL '58 days'),
  ('f0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '60 days')::DATE, 8.0, 'VPC design',               TRUE, 'a0000001-0000-0000-0000-000000000002', NOW() - INTERVAL '58 days'),
  ('f0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '59 days')::DATE, 8.0, 'Networking review',        TRUE, 'a0000001-0000-0000-0000-000000000002', NOW() - INTERVAL '58 days'),
  ('f0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '9 days')::DATE,  7.5, 'EKS cluster setup',        TRUE, NULL, NULL),
  ('f0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '8 days')::DATE,  6.0, 'Kubernetes manifests',     TRUE, NULL, NULL),
  ('f0000001-0000-0000-0000-000000000008', 'a0000001-0000-0000-0000-000000000004', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '9 days')::DATE,  8.0, 'GitHub Actions setup',     TRUE, NULL, NULL),
  ('f0000001-0000-0000-0000-000000000012', 'a0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '7 days')::DATE,  3.0, 'Communication plan draft', TRUE, NULL, NULL);

-- GOALS (OKRs)
INSERT INTO goals (id, title, description, owner_id, project_id, type, status, start_date, due_date) VALUES
  ('a1000001-0000-0000-0000-000000000001',
   'Achieve 95% Client Satisfaction Across All Active Projects',
   'Ensure all clients rate their engagement 4.5+ out of 5',
   'a0000001-0000-0000-0000-000000000001', NULL, 'COMPANY', 'ON_TRACK',
   DATE_TRUNC('year', NOW())::DATE, (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000002',
   'Grow Firm Revenue by 40% YoY',
   'Expand client base and increase project margins through operational excellence',
   'a0000001-0000-0000-0000-000000000001', NULL, 'COMPANY', 'ON_TRACK',
   DATE_TRUNC('year', NOW())::DATE, (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000003',
   'Deliver Digital Transformation Roadmap on Time and Budget',
   'Complete all milestones within 5% of budget and deadline',
   'a0000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', 'INDIVIDUAL', 'ON_TRACK',
   (NOW() - INTERVAL '90 days')::DATE, (NOW() + INTERVAL '180 days')::DATE),
  ('a1000001-0000-0000-0000-000000000004',
   'Complete AWS Certified Solutions Architect Certification',
   'Professional development goal for cloud expertise',
   'a0000001-0000-0000-0000-000000000004', NULL, 'INDIVIDUAL', 'AT_RISK',
   DATE_TRUNC('year', NOW())::DATE, (DATE_TRUNC('year', NOW()) + INTERVAL '6 months')::DATE);

-- KEY RESULTS
INSERT INTO key_results (goal_id, title, metric_type, target_value, current_value, unit, due_date) VALUES
  ('a1000001-0000-0000-0000-000000000001', 'Average NPS score across all projects',   'NUMBER',     70,      58,     'points', (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000001', 'Client satisfaction surveys completed',   'PERCENTAGE', 100,     65,     '%',      (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000001', 'Zero project escalations to exec level',  'BOOLEAN',    1,       1,      '',       (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000002', 'Total annual revenue',                    'CURRENCY',   2500000, 890000, 'USD',    (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000002', 'New enterprise clients signed',           'NUMBER',     5,       2,      'clients',(DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000002', 'Average project margin',                  'PERCENTAGE', 35,      28,     '%',      (DATE_TRUNC('year', NOW()) + INTERVAL '1 year - 1 day')::DATE),
  ('a1000001-0000-0000-0000-000000000003', 'Sprint velocity above 30 pts/sprint',     'NUMBER',     30,      28,     'points', (NOW() + INTERVAL '180 days')::DATE),
  ('a1000001-0000-0000-0000-000000000003', 'Budget utilization under 100%',           'PERCENTAGE', 100,     42,     '%',      (NOW() + INTERVAL '180 days')::DATE),
  ('a1000001-0000-0000-0000-000000000004', 'Practice exams passing score',            'PERCENTAGE', 90,      72,     '%',      (DATE_TRUNC('year', NOW()) + INTERVAL '6 months')::DATE),
  ('a1000001-0000-0000-0000-000000000004', 'Study hours completed',                   'NUMBER',     80,      35,     'hours',  (DATE_TRUNC('year', NOW()) + INTERVAL '6 months')::DATE);

-- EXPENSES
INSERT INTO expenses (id, project_id, submitted_by, approved_by, category, amount, currency, date, description, status) VALUES
  ('a2000001-0000-0000-0000-000000000001', 'b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000005', 'SOFTWARE', 299.00, 'USD', (NOW() - INTERVAL '50 days')::DATE, 'AWS architecture diagramming tool license', 'APPROVED'),
  ('a2000001-0000-0000-0000-000000000002', 'b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000004', NULL,                                    'TRAVEL',   485.50, 'USD', (NOW() - INTERVAL '9 days')::DATE,  'Flight to client HQ for on-site workshop',  'PENDING'),
  ('a2000001-0000-0000-0000-000000000003', 'b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000005', 'MEALS',    127.80, 'USD', (NOW() - INTERVAL '45 days')::DATE, 'Client dinner — stakeholder alignment',      'APPROVED');

-- INVOICES
INSERT INTO invoices (id, project_id, client_id, invoice_number, status, issue_date, due_date, paid_date, subtotal, tax_rate, tax_amount, total, notes, payment_terms, created_by) VALUES
  ('a3000001-0000-0000-0000-000000000001',
   'b0000001-0000-0000-0000-000000000001',
   'c0000001-0000-0000-0000-000000000001',
   'INV-001', 'PAID',
   (NOW() - INTERVAL '55 days')::DATE,
   (NOW() - INTERVAL '41 days')::DATE,
   (NOW() - INTERVAL '45 days')::DATE,
   18500.00, 8.5, 1572.50, 20072.50,
   'Sprint 1 completion payment — Digital Transformation Roadmap',
   'Net 14 days',
   'a0000001-0000-0000-0000-000000000005'),
  ('a3000001-0000-0000-0000-000000000002',
   'b0000001-0000-0000-0000-000000000001',
   'c0000001-0000-0000-0000-000000000001',
   'INV-002', 'SENT',
   (NOW() - INTERVAL '5 days')::DATE,
   (NOW() + INTERVAL '9 days')::DATE,
   NULL,
   22400.00, 8.5, 1904.00, 24304.00,
   'Sprint 2 mid-sprint milestone payment',
   'Net 14 days',
   'a0000001-0000-0000-0000-000000000005');

-- INVOICE LINE ITEMS
INSERT INTO invoice_line_items (invoice_id, description, quantity, unit_price, total, line_type) VALUES
  ('a3000001-0000-0000-0000-000000000001', 'Cloud Infrastructure Setup — 80 hours @ $150/hr',        80,  150.00,   12000.00, 'TIME'),
  ('a3000001-0000-0000-0000-000000000001', 'Process Assessment & Documentation — 40 hours @ $130/hr', 40,  130.00,    5200.00, 'TIME'),
  ('a3000001-0000-0000-0000-000000000001', 'Software licenses reimbursement',                          1,   299.00,     299.00, 'EXPENSE'),
  ('a3000001-0000-0000-0000-000000000001', 'Early completion discount',                                1,  -999.00,    -999.00, 'DISCOUNT'),
  ('a3000001-0000-0000-0000-000000000002', 'Cloud Migration Phase 1 — 120 hours @ $150/hr',          120,  150.00,   18000.00, 'TIME'),
  ('a3000001-0000-0000-0000-000000000002', 'Change Management Consulting — 32 hours @ $130/hr',       32,  130.00,    4160.00, 'TIME'),
  ('a3000001-0000-0000-0000-000000000002', 'Travel expenses — client HQ visit',                        1,   485.50,     485.50, 'EXPENSE'),
  ('a3000001-0000-0000-0000-000000000002', 'Client meals — stakeholder meetings',                      1,   127.80,     127.80, 'EXPENSE');

-- SPRINT DAILY SNAPSHOTS (Sprint 1 burndown)
INSERT INTO sprint_daily_snapshots (sprint_id, date, remaining_points, ideal_remaining) VALUES
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '60 days')::DATE, 34, 34.0),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '59 days')::DATE, 32, 30.6),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '58 days')::DATE, 28, 27.2),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '57 days')::DATE, 28, 23.8),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '56 days')::DATE, 21, 20.4),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '53 days')::DATE, 18, 13.6),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '52 days')::DATE, 13, 10.2),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '51 days')::DATE, 10,  6.8),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '50 days')::DATE,  6,  3.4),
  ('d0000001-0000-0000-0000-000000000001', (NOW() - INTERVAL '46 days')::DATE,  6,  0.0);

-- Sprint 2 (active) burndown snapshots
INSERT INTO sprint_daily_snapshots (sprint_id, date, remaining_points, ideal_remaining) VALUES
  ('d0000001-0000-0000-0000-000000000002', (NOW() - INTERVAL '10 days')::DATE, 40, 40.0),
  ('d0000001-0000-0000-0000-000000000002', (NOW() - INTERVAL '9 days')::DATE,  40, 34.3),
  ('d0000001-0000-0000-0000-000000000002', (NOW() - INTERVAL '8 days')::DATE,  37, 28.6),
  ('d0000001-0000-0000-0000-000000000002', (NOW() - INTERVAL '7 days')::DATE,  34, 22.9);

-- PROJECT DOD ITEMS
INSERT INTO project_dod_items (project_id, title, order_index) VALUES
  ('b0000001-0000-0000-0000-000000000001', 'Code reviewed by at least one team member',    1),
  ('b0000001-0000-0000-0000-000000000001', 'Tests pass in CI/CD pipeline',                 2),
  ('b0000001-0000-0000-0000-000000000001', 'Documentation updated in Confluence',          3),
  ('b0000001-0000-0000-0000-000000000001', 'Acceptance criteria validated with PM',        4);

-- NOTIFICATIONS
INSERT INTO notifications (user_id, type, title, body, link, is_read) VALUES
  ('a0000001-0000-0000-0000-000000000003', 'task_assigned',   'New task assigned',          'You have been assigned: Migrate authentication service to EKS', '/projects/b0000001-0000-0000-0000-000000000001', FALSE),
  ('a0000001-0000-0000-0000-000000000004', 'sprint_started',  'Sprint 2 has started',       'Sprint 2 — Migration Phase 1 is now active',                    '/projects/b0000001-0000-0000-0000-000000000001', FALSE),
  ('a0000001-0000-0000-0000-000000000003', 'invoice_paid',    'Invoice INV-001 paid',       'Acme Corp has paid invoice INV-001 for $20,072.50',              '/finance/invoices/a3000001-0000-0000-0000-000000000001', TRUE),
  ('a0000001-0000-0000-0000-000000000004', 'expense_pending', 'Expense pending approval',   'Your travel expense of $485.50 is awaiting approval',            '/finance/expenses', FALSE);
