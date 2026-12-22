create table if not exists public.shared_study_materials (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('vocabulary', 'kanji', 'grammar')),
  level text not null check (level in ('N5', 'N4')),
  title text not null,
  reading text not null default '',
  kanji_reading text not null default '',
  kana_reading text not null default '',
  meaning text not null,
  example text not null default '',
  notes text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shared_study_materials enable row level security;

grant select, insert, update, delete
on public.shared_study_materials
to authenticated;

drop policy if exists "Authenticated users can view shared materials"
on public.shared_study_materials;
create policy "Authenticated users can view shared materials"
on public.shared_study_materials
for select
to authenticated
using (true);

drop policy if exists "Admins can add shared materials"
on public.shared_study_materials;
create policy "Admins can add shared materials"
on public.shared_study_materials
for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update shared materials"
on public.shared_study_materials;
create policy "Admins can update shared materials"
on public.shared_study_materials
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete shared materials"
on public.shared_study_materials;
create policy "Admins can delete shared materials"
on public.shared_study_materials
for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create index if not exists shared_study_materials_category_level_idx
on public.shared_study_materials (category, level);

-- Grant admin access to a trusted account by setting app_metadata.role to "admin"
-- in Supabase Dashboard > Authentication > Users. Do not set this in user_metadata.
