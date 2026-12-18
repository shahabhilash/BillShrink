-- BillShrink initial schema
-- All tables enable RLS with NO public policies: only server-side service role may access them.

create table if not exists public.reports (
  id text primary key,
  workload jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  email text not null,
  company text,
  role text,
  spend_band text,
  report_id text references public.reports(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.alert_signups (
  id bigserial primary key,
  email text not null,
  report_id text references public.reports(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint alert_signups_email_report_unique unique (email, report_id)
);

create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0)
);

create table if not exists public.llm_spend (
  day date primary key,
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0)
);

-- Indexes for common lookups
create index if not exists reports_created_at_idx on public.reports (created_at desc);
create index if not exists leads_report_id_idx on public.leads (report_id);
create index if not exists leads_email_idx on public.leads (email);
create index if not exists alert_signups_report_id_idx on public.alert_signups (report_id);

-- Row Level Security: enabled with no public policies (service role bypasses RLS)
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.alert_signups enable row level security;
alter table public.rate_limits enable row level security;
alter table public.llm_spend enable row level security;

-- Atomic fixed-window rate limit check + increment
create or replace function public.check_and_increment_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_max integer
)
returns table (
  allowed boolean,
  current_count integer,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limits%rowtype;
begin
  insert into public.rate_limits as rl (key, window_start, count)
  values (p_key, v_now, 1)
  on conflict (key) do update
  set
    window_start = case
      when rl.window_start + make_interval(secs => p_window_seconds) <= v_now then v_now
      else rl.window_start
    end,
    count = case
      when rl.window_start + make_interval(secs => p_window_seconds) <= v_now then 1
      else rl.count + 1
    end
  returning * into v_row;

  allowed := v_row.count <= p_max;
  current_count := v_row.count;
  remaining := greatest(0, p_max - v_row.count);
  reset_at := v_row.window_start + make_interval(secs => p_window_seconds);
  return next;
end;
$$;

-- Atomic daily LLM spend accumulation
create or replace function public.record_llm_spend(
  p_day date,
  p_cost_usd numeric
)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total numeric(12, 6);
begin
  insert into public.llm_spend as ls (day, cost_usd)
  values (p_day, greatest(0, p_cost_usd))
  on conflict (day) do update
  set cost_usd = ls.cost_usd + greatest(0, excluded.cost_usd)
  returning ls.cost_usd into v_total;

  return v_total;
end;
$$;

-- Lock down RPC execution strictly to service_role
revoke all on function public.check_and_increment_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_and_increment_rate_limit(text, integer, integer) to service_role;

revoke all on function public.record_llm_spend(date, numeric) from public, anon, authenticated;
grant execute on function public.record_llm_spend(date, numeric) to service_role;
