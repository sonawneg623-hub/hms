-- Hospital management tables. Every table is private until a user is listed in public.staff.

create table public.staff (
  user_id text primary key references auth."user"(id) on delete cascade,
  role    text not null check (role in ('ADMIN','DOCTOR','RECEPTION'))
);
alter table public.staff enable row level security;
create policy "staff_see_self" on public.staff for select
  to authenticated using (user_id = (select auth.uid()));
grant select on public.staff to authenticated;

create table public.patients (
  id         bigint generated always as identity primary key,
  full_name  text not null,
  age        integer,
  gender     text,
  phone      text,
  notes      text,
  created_at timestamptz not null default now()
);

create table public.doctors (
  id         bigint generated always as identity primary key,
  full_name  text not null,
  department text not null,
  phone      text,
  created_at timestamptz not null default now()
);

create table public.appointments (
  id           bigint generated always as identity primary key,
  patient_id   bigint not null references public.patients(id) on delete cascade,
  doctor_id    bigint not null references public.doctors(id) on delete cascade,
  scheduled_at timestamptz not null,
  reason       text,
  status       text not null default 'BOOKED' check (status in ('BOOKED','COMPLETED','CANCELLED')),
  created_at   timestamptz not null default now()
);
create index appointments_patient_idx on public.appointments (patient_id);
create index appointments_doctor_idx on public.appointments (doctor_id);

create table public.beds (
  id           bigint generated always as identity primary key,
  ward         text not null,
  bed_number   text not null,
  occupied     boolean not null default false,
  patient_name text,
  created_at   timestamptz not null default now()
);

alter table public.patients enable row level security;
alter table public.doctors enable row level security;
alter table public.appointments enable row level security;
alter table public.beds enable row level security;

-- Any staff member can read, add and edit. Only ADMIN can delete.
do $$
declare t text;
begin
  foreach t in array array['patients','doctors','appointments','beds'] loop
    execute format($f$create policy "%1$s_staff_select" on public.%1$s for select to authenticated
      using (exists (select 1 from public.staff s where s.user_id = (select auth.uid())))$f$, t);
    execute format($f$create policy "%1$s_staff_insert" on public.%1$s for insert to authenticated
      with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid())))$f$, t);
    execute format($f$create policy "%1$s_staff_update" on public.%1$s for update to authenticated
      using (exists (select 1 from public.staff s where s.user_id = (select auth.uid())))
      with check (exists (select 1 from public.staff s where s.user_id = (select auth.uid())))$f$, t);
    execute format($f$create policy "%1$s_admin_delete" on public.%1$s for delete to authenticated
      using (exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.role = 'ADMIN'))$f$, t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
