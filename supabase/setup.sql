-- MathQuest database. Paste everything into Supabase > SQL Editor and click Run.
-- It is safe to run again: it never deletes saved progress.

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique default auth.uid() references auth.users (id) on delete cascade, -- the Google account
  nickname text not null check (char_length(nickname) between 1 and 16),
  grade smallint not null check (grade between 1 and 9),
  parent_email text not null check (char_length(parent_email) <= 254 and parent_email like '%_@_%'),
  -- Used only when fullRegistration is true in js/config.js:
  name text check (char_length(name) between 1 and 60),
  age smallint check (age between 5 and 19),
  school text check (char_length(school) between 1 and 100),
  student_email text check (char_length(student_email) <= 254 and student_email like '%_@_%'),
  consent_at timestamptz not null, -- when a parent ticked the consent box
  state jsonb not null default '{}' check (pg_column_size(state) < 200000), -- levels, badges, points
  rev integer not null default 0,     -- goes up with every change of "state"
  epoch integer not null default 0,   -- goes up when all progress is deleted
  created_at timestamptz not null default now()
);

create table if not exists public.answers (
  student_id uuid not null references public.students (id) on delete cascade,
  uid text not null check (char_length(uid) <= 60),
  day date not null, t bigint not null,
  topic text not null check (char_length(topic) <= 30), domain text not null check (char_length(domain) <= 30),
  level smallint not null check (level between 1 and 5), template text not null check (char_length(template) <= 60),
  score real not null, solved boolean not null, tries integer not null, seconds integer not null,
  mode text not null check (char_length(mode) <= 20), quick boolean not null default false, again boolean not null default false, working boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (student_id, uid)
);
create index if not exists answers_changed on public.answers (student_id, updated_at);

create table if not exists public.mistakes (
  student_id uuid not null references public.students (id) on delete cascade,
  uid text not null check (char_length(uid) <= 60),
  topic text not null check (char_length(topic) <= 30), stage smallint not null check (stage between 0 and 3), due date not null,
  data jsonb not null check (pg_column_size(data) < 60000), -- the question, the answers given and the tries
  updated_at timestamptz not null default now(),
  primary key (student_id, uid)
);
create index if not exists mistakes_changed on public.mistakes (student_id, updated_at);

-- The database sets the time of each change, so clocks on the devices do not matter.
create or replace function public.mq_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create or replace trigger answers_touch before insert or update on public.answers for each row execute function public.mq_touch();
create or replace trigger mistakes_touch before insert or update on public.mistakes for each row execute function public.mq_touch();

-- Access rules: a signed-in student reaches only their own profile and progress.
-- Nobody else reaches anything through the app. The project owner can see all tables in the Supabase dashboard.
alter table public.students enable row level security;
alter table public.answers enable row level security;
alter table public.mistakes enable row level security;

drop policy if exists "own profile" on public.students;
create policy "own profile" on public.students for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "own answers" on public.answers;
create policy "own answers" on public.answers for all to authenticated
  using (student_id in (select id from public.students where owner_id = (select auth.uid())))
  with check (student_id in (select id from public.students where owner_id = (select auth.uid())));
drop policy if exists "own mistakes" on public.mistakes;
create policy "own mistakes" on public.mistakes for all to authenticated
  using (student_id in (select id from public.students where owner_id = (select auth.uid())))
  with check (student_id in (select id from public.students where owner_id = (select auth.uid())));

revoke all on public.students, public.answers, public.mistakes from anon, public;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.students, public.answers, public.mistakes to authenticated;

-- Delete all progress of one student, on every device. The access rules above still apply.
create or replace function public.reset_student(student uuid) returns void language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.answers where student_id = student;
  delete from public.mistakes where student_id = student;
  update public.students set state = '{}', rev = rev + 1, epoch = epoch + 1 where id = student;
end $$;

-- Delete the signed-in account. Profile, answers and mistakes go with it.
create or replace function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.reset_student(uuid), public.delete_my_account() from public, anon;
grant execute on function public.reset_student(uuid), public.delete_my_account() to authenticated;
