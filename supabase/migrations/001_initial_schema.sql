create type public.app_role as enum ('teacher', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role app_role not null default 'teacher'
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  position integer not null,
  unique(class_id, position)
);

create table public.phone_sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  session_date date not null default current_date,
  closed boolean not null default false,
  unique(class_id, session_date)
);

create table public.phone_slots (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.phone_sessions(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  position integer not null,
  phone_in boolean not null default false,
  unique(session_id, position)
);

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.phone_sessions enable row level security;
alter table public.phone_slots enable row level security;

create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Teachers manage own classes" on public.classes for all using (auth.uid() = teacher_id);
create policy "Teachers manage own students" on public.students for all using (
  exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid())
);
create policy "Teachers manage own sessions" on public.phone_sessions for all using (
  exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid())
);
create policy "Teachers manage own slots" on public.phone_slots for all using (
  exists (
    select 1 from public.phone_sessions s
    join public.classes c on c.id = s.class_id
    where s.id = session_id and c.teacher_id = auth.uid()
  )
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
