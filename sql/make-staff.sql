-- Run this in Amplify console > SQL Editor AFTER the demo users have created their accounts.
insert into public.staff (user_id, role)
select id, 'ADMIN' from auth."user" where email in ('admin@hospital.example', 'admin@amplify.com')
on conflict (user_id) do update set role = excluded.role;

insert into public.staff (user_id, role)
select id, 'DOCTOR' from auth."user" where email = 'doctor@hospital.example'
on conflict (user_id) do update set role = excluded.role;

insert into public.staff (user_id, role)
select id, 'RECEPTION' from auth."user" where email = 'reception@hospital.example'
on conflict (user_id) do update set role = excluded.role;

-- Optional sample data
insert into public.doctors (full_name, department, phone) values
  ('Dr. Anita Deshmukh', 'General Medicine', '9800000001'),
  ('Dr. Rahul Patil', 'Orthopaedics', '9800000002');
insert into public.beds (ward, bed_number) values
  ('General', 'G-01'), ('General', 'G-02'), ('ICU', 'ICU-01');
