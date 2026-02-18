-- Run this SQL in your Supabase SQL editor to create the required tables

-- Create users table
create table if not exists users (
  id text primary key,
  username text unique not null,
  role text check (role in ('admin', 'supervisor')) not null,
  password text,
  full_name text not null,
  designation text not null,
  phone text not null,
  email text not null,
  address text not null,
  image_url text,
  created_at timestamp with time zone default now()
);

-- Create categories table
create table if not exists categories (
  id text primary key,
  name text not null,
  type text check (type in ('Positive', 'Negative', 'Attendance')) not null,
  default_severity text check (default_severity in ('Minor', 'Moderate', 'Major', 'Critical')) not null,
  is_active boolean default true,
  created_at timestamp with time zone default now()
);

-- Create employees table
create table if not exists employees (
  id text primary key,
  name text not null,
  shift text not null,
  training_required boolean default false,
  created_at timestamp with time zone default now()
);

-- Create incidents table
create table if not exists incidents (
  id text primary key,
  timestamp text not null,
  log_date text not null,
  shift text not null,
  employee_id text not null,
  type text check (type in ('Positive', 'Negative', 'Attendance')) not null,
  category_id text not null,
  description text not null,
  severity text check (severity in ('Minor', 'Moderate', 'Major', 'Critical')) not null,
  score integer not null,
  supervisor text not null,
  image_url text,
  notes text,
  created_at timestamp with time zone default now()
);

-- Create reminders table
create table if not exists reminders (
  id text primary key,
  title text not null,
  description text not null,
  target_date text not null,
  recurrence text check (recurrence in ('once', 'daily', 'weekly', 'monthly')) not null,
  days_of_week jsonb,
  is_completed boolean default false,
  created_by text not null,
  created_at timestamp with time zone default now()
);

-- Create severity_scores table
create table if not exists severity_scores (
  id text primary key default 'scores',
  minor integer not null,
  moderate integer not null,
  major integer not null,
  critical integer not null,
  updated_at timestamp with time zone default now()
);

-- Create current_session table (to store logged in user)
create table if not exists current_session (
  id text primary key default 'current',
  user_data jsonb,
  updated_at timestamp with time zone default now()
);

-- Insert default data
-- Default categories
insert into categories (id, name, type, default_severity, is_active) values
  ('p1', 'Quality Achievement', 'Positive', 'Major', true),
  ('p2', 'Safety Initiative', 'Positive', 'Moderate', true),
  ('p3', 'Process Improvement', 'Positive', 'Major', true),
  ('p4', 'Team Leadership', 'Positive', 'Moderate', true),
  ('p5', 'Customer Satisfaction', 'Positive', 'Major', true),
  ('n1', 'Quality Defect', 'Negative', 'Moderate', true),
  ('n2', 'Safety Violation', 'Negative', 'Major', true),
  ('n3', 'Process Deviation', 'Negative', 'Moderate', true),
  ('n4', 'Equipment Misuse', 'Negative', 'Major', true),
  ('n5', 'Documentation Error', 'Negative', 'Minor', true),
  ('n6', 'Communication Issue', 'Negative', 'Minor', true),
  ('n7', 'Time Management', 'Negative', 'Moderate', true),
  ('n8', 'QC Failure', 'Negative', 'Critical', true),
  ('a1', 'Late Arrival', 'Attendance', 'Moderate', true),
  ('a2', 'Early Departure', 'Attendance', 'Moderate', true),
  ('a3', 'Absent Without Leave', 'Attendance', 'Major', true),
  ('a4', 'Missed Break', 'Attendance', 'Minor', true)
on conflict (id) do nothing;

-- Default severity scores
insert into severity_scores (id, minor, moderate, major, critical) values
  ('scores', 5, 10, 20, 40)
on conflict (id) do nothing;

-- Default employees
insert into employees (id, name, shift, training_required) values
  ('emp-1', 'John Smith', 'Morning', false),
  ('emp-2', 'Sarah Johnson', 'Afternoon', false),
  ('emp-3', 'Mike Davis', 'Night', false),
  ('emp-4', 'Lisa Wilson', 'Morning', true),
  ('emp-5', 'Robert Brown', 'Afternoon', false),
  ('emp-6', 'Emily Chen', 'Night', false),
  ('emp-7', 'David Miller', 'Morning', true),
  ('emp-8', 'Jennifer Taylor', 'Afternoon', false)
on conflict (id) do nothing;

-- Default current session
insert into current_session (id, user_data) values
  ('current', null)
on conflict (id) do nothing;

-- Default users
insert into users (id, username, role, password, full_name, designation, phone, email, address) values
  ('admin-1', 'admin', 'admin', 'admin123', 'System Administrator', 'Admin', '+1234567890', 'admin@example.com', 'Head Office'),
  ('sup-1', 'supervisor1', 'supervisor', 'sup123', 'John Supervisor', 'Shift Supervisor', '+1234567891', 'sup1@example.com', 'Factory Floor')
on conflict (username) do nothing;