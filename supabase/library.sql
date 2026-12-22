create table if not exists public.library_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('vocabulary', 'kanji', 'grammar')),
  level text not null check (level in ('N5', 'N4')),
  title text not null,
  reading text not null default '',
  kanji_reading text not null default '',
  kana_reading text not null default '',
  meaning text not null,
  example text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.library_entries
  add column if not exists kanji_reading text not null default '',
  add column if not exists kana_reading text not null default '';

update public.library_entries
set kana_reading = reading
where category in ('kanji', 'vocabulary')
  and kana_reading = ''
  and reading <> '';

create index if not exists library_entries_user_category_level_idx
  on public.library_entries (user_id, category, level);

alter table public.library_entries enable row level security;
grant select, insert, update, delete on public.library_entries to authenticated;

drop policy if exists "Users can view their library entries" on public.library_entries;
create policy "Users can view their library entries"
on public.library_entries
for select
using (auth.uid() = user_id);

drop policy if exists "Users can add their library entries" on public.library_entries;
create policy "Users can add their library entries"
on public.library_entries
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their library entries" on public.library_entries;
create policy "Users can update their library entries"
on public.library_entries
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their library entries" on public.library_entries;
create policy "Users can delete their library entries"
on public.library_entries
for delete
using (auth.uid() = user_id);
