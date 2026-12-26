-- ============================================================================
-- PUPL King & Queen 2027 — Supabase PostgreSQL Schema & RLS Setup
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Trigger helper for updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Event Settings
create table if not exists public.event_settings (
  id bigint generated always as identity primary key,
  event_title text not null default 'University Fresher Welcome 2027',
  is_voting_open boolean not null default true,
  show_results boolean not null default false,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_event_settings_updated_at on public.event_settings;
create trigger trg_event_settings_updated_at
  before update on public.event_settings
  for each row
  execute function public.set_updated_at();

-- Seed default event setting if table is empty
insert into public.event_settings (event_title, is_voting_open, show_results)
select 'University Fresher Welcome 2027', true, false
where not exists (select 1 from public.event_settings);

-- 3. Contestants
create table if not exists public.contestants (
  id bigint generated always as identity primary key,
  number integer not null check (number > 0),
  name text not null check (char_length(trim(name)) > 0),
  division text not null check (division in ('Male', 'Female')),
  major text not null check (char_length(trim(major)) > 0),
  bio text not null default '',
  image_url text not null default '',
  vote_count integer not null default 0 check (vote_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (division, number)
);

drop trigger if exists trg_contestants_updated_at on public.contestants;
create trigger trg_contestants_updated_at
  before update on public.contestants
  for each row
  execute function public.set_updated_at();

create index if not exists idx_contestants_division_number
  on public.contestants (division, number);

-- 4. Voter Codes
create table if not exists public.voter_codes (
  id bigint generated always as identity primary key,
  code text not null unique check (code = upper(trim(code)) and char_length(code) > 0),
  is_used_for_king boolean not null default false,
  is_used_for_prince boolean not null default false,
  is_used_for_mr_popular boolean not null default false,
  is_used_for_queen boolean not null default false,
  is_used_for_princess boolean not null default false,
  is_used_for_ms_popular boolean not null default false,
  is_used boolean generated always as (
    is_used_for_king
    or is_used_for_prince
    or is_used_for_mr_popular
    or is_used_for_queen
    or is_used_for_princess
    or is_used_for_ms_popular
  ) stored,
  created_at timestamptz not null default now()
);

create index if not exists idx_voter_codes_is_used
  on public.voter_codes (is_used);

-- 5. Votes
create table if not exists public.votes (
  id bigint generated always as identity primary key,
  voter_code_id bigint not null references public.voter_codes(id) on delete cascade,
  contestant_id bigint not null references public.contestants(id) on delete cascade,
  category text not null check (
    category in ('King', 'Prince', 'Mr. Popular', 'Queen', 'Princess', 'Ms. Popular')
  ),
  created_at timestamptz not null default now(),
  -- One vote per voter code per award title
  unique (voter_code_id, category),
  -- Cannot vote for the same contestant across multiple titles
  unique (voter_code_id, contestant_id)
);

create index if not exists idx_votes_contestant_category
  on public.votes (contestant_id, category);

create index if not exists idx_votes_voter_code_id
  on public.votes (voter_code_id);

-- 6. Row Level Security (RLS) & Grants
-- Explicitly grant public schema/table read access for Data API (anon/authenticated)
-- and enable RLS on every exposed table in public.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.event_settings, public.contestants to anon, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

alter table public.event_settings enable row level security;
alter table public.contestants enable row level security;
alter table public.voter_codes enable row level security;
alter table public.votes enable row level security;

-- Public read access for event settings & contestants (used by the voting page).
-- Admin writes, voter_codes, and raw votes are accessed only via server-side
-- API routes using the Supabase service_role key (never exposed to the browser).
drop policy if exists "Public can read event settings" on public.event_settings;
create policy "Public can read event settings"
  on public.event_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read contestants" on public.contestants;
create policy "Public can read contestants"
  on public.contestants
  for select
  to anon, authenticated
  using (true);

-- 7. Atomic Vote Casting Function (called from server-side /api/vote via service_role)
create or replace function public.cast_vote(
  p_contestant_id bigint,
  p_category text,
  p_voter_code text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_settings record;
  v_contestant record;
  v_voter_code record;
  v_existing_category text;
  v_normalized_code text := upper(trim(coalesce(p_voter_code, '')));
  v_already_used boolean := false;
begin
  if p_contestant_id is null or p_contestant_id <= 0 or coalesce(trim(p_category), '') = '' or v_normalized_code = '' then
    return jsonb_build_object('status', 400, 'success', false, 'message', 'Contestant, award title, and voter code are required.');
  end if;

  select * into v_settings from public.event_settings limit 1;
  if not found or not v_settings.is_voting_open then
    return jsonb_build_object('status', 403, 'success', false, 'message', 'Voting is currently closed.');
  end if;

  select * into v_contestant from public.contestants where id = p_contestant_id for update;
  if not found then
    return jsonb_build_object('status', 404, 'success', false, 'message', 'Contestant not found.');
  end if;

  if (v_contestant.division = 'Male' and p_category not in ('King', 'Prince', 'Mr. Popular'))
     or (v_contestant.division = 'Female' and p_category not in ('Queen', 'Princess', 'Ms. Popular')) then
    return jsonb_build_object('status', 400, 'success', false, 'message', format('"%s" is not a valid award title for the %s division.', p_category, v_contestant.division));
  end if;

  select * into v_voter_code from public.voter_codes where code = v_normalized_code for update;
  if not found then
    return jsonb_build_object('status', 404, 'success', false, 'message', 'Invalid voter code. Please check your code and try again.');
  end if;

  v_already_used := case p_category
    when 'King' then v_voter_code.is_used_for_king
    when 'Prince' then v_voter_code.is_used_for_prince
    when 'Mr. Popular' then v_voter_code.is_used_for_mr_popular
    when 'Queen' then v_voter_code.is_used_for_queen
    when 'Princess' then v_voter_code.is_used_for_princess
    when 'Ms. Popular' then v_voter_code.is_used_for_ms_popular
    else true
  end;

  if v_already_used then
    return jsonb_build_object('status', 409, 'success', false, 'message', format('This voter code has already been used to vote for %s.', p_category));
  end if;

  select category into v_existing_category
  from public.votes
  where voter_code_id = v_voter_code.id and contestant_id = v_contestant.id
  limit 1;

  if found then
    return jsonb_build_object('status', 409, 'success', false, 'message', format('This voter code has already voted for %s (%s). You cannot vote for the same contestant in another title.', v_contestant.name, v_existing_category));
  end if;

  insert into public.votes (voter_code_id, contestant_id, category)
  values (v_voter_code.id, v_contestant.id, p_category);

  update public.voter_codes
  set
    is_used_for_king = is_used_for_king or (p_category = 'King'),
    is_used_for_prince = is_used_for_prince or (p_category = 'Prince'),
    is_used_for_mr_popular = is_used_for_mr_popular or (p_category = 'Mr. Popular'),
    is_used_for_queen = is_used_for_queen or (p_category = 'Queen'),
    is_used_for_princess = is_used_for_princess or (p_category = 'Princess'),
    is_used_for_ms_popular = is_used_for_ms_popular or (p_category = 'Ms. Popular')
  where id = v_voter_code.id;

  update public.contestants
  set vote_count = vote_count + 1
  where id = v_contestant.id;

  return jsonb_build_object(
    'status', 200,
    'success', true,
    'message', format('Your vote for %s (%s) has been recorded!', v_contestant.name, p_category)
  );
end;
$$;

revoke all on function public.cast_vote(bigint, text, text) from public;
grant execute on function public.cast_vote(bigint, text, text) to service_role;
