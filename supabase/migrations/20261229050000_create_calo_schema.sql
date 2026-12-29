-- Migration: create_calo_schema
-- Rollback: forward-only; to undo, create a new migration dropping the schema (no data yet).
-- Everything lives in the schema `calo`: hosted projects are shared with another app (ADR-0003).

begin;

create schema if not exists calo;
revoke all on schema calo from public;
grant usage on schema calo to authenticated;

-- Functions are callable by nobody until a migration grants EXECUTE.
alter default privileges revoke execute on functions from public;

create type calo.food_category as enum
  ('protein', 'carbs', 'fat', 'vegetable', 'fruit', 'supplement', 'other');
create type calo.food_source as enum ('manual', 'ai', 'import');
create type calo.sex as enum ('male', 'female');
create type calo.goal_mode as enum ('cut', 'maintain', 'bulk');

create function calo.fn_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create table calo.foods (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null,
  category    calo.food_category not null default 'other',
  -- What a quantity of 1 means: "lạng", "viên", "scoop"…
  unit        text not null,
  -- Nutrients per 1 unit. A missing key means unknown, which is not the same as 0.
  nutrients   jsonb not null default '{}',
  is_animal   boolean not null default false,
  -- VND per 1 unit.
  price       integer,
  -- Most that should be eaten in a day, in units.
  daily_max   numeric(9, 3),
  source      calo.food_source not null default 'manual',
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint uq_foods_user_id_id unique (user_id, id),
  constraint uq_foods_user_id_name unique (user_id, name),
  constraint ck_foods_name_length check (length(btrim(name)) between 1 and 80),
  constraint ck_foods_unit_length check (length(btrim(unit)) between 1 and 20),
  constraint ck_foods_nutrients_object check (jsonb_typeof(nutrients) = 'object'),
  constraint ck_foods_price_range check (price between 0 and 100000000),
  constraint ck_foods_daily_max_positive check (daily_max > 0)
);

-- Portions of a day (ADR-0002). Planned while eaten_at is null.
create table calo.day_portions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day         date not null,
  food_id     uuid not null,
  quantity    numeric(9, 3) not null,
  -- What was typed, such as "2.65-1.2".
  expression  text,
  eaten_at    timestamptz,
  created_at  timestamptz not null default now(),
  constraint fk_day_portions_food
    foreign key (user_id, food_id) references calo.foods (user_id, id),
  constraint ck_day_portions_quantity_range check (quantity > 0 and quantity <= 10000),
  constraint ck_day_portions_expression_length check (length(expression) <= 60)
);
create index idx_day_portions_user_id_day on calo.day_portions (user_id, day);
create index idx_day_portions_user_id_food_id_day on calo.day_portions (user_id, food_id, day desc);

create table calo.templates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint uq_templates_user_id_id unique (user_id, id),
  constraint uq_templates_user_id_name unique (user_id, name),
  constraint ck_templates_name_length check (length(btrim(name)) between 1 and 40)
);

create table calo.template_items (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  template_id uuid not null,
  food_id     uuid not null,
  quantity    numeric(9, 3) not null,
  constraint pk_template_items primary key (template_id, food_id),
  constraint fk_template_items_template
    foreign key (user_id, template_id) references calo.templates (user_id, id) on delete cascade,
  constraint fk_template_items_food
    foreign key (user_id, food_id) references calo.foods (user_id, id) on delete cascade,
  constraint ck_template_items_quantity_range check (quantity > 0 and quantity <= 10000)
);

create table calo.weights (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day         date not null,
  kg          numeric(5, 2) not null,
  created_at  timestamptz not null default now(),
  constraint pk_weights primary key (user_id, day),
  constraint ck_weights_kg_range check (kg between 20 and 400)
);

create table calo.profiles (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sex         calo.sex not null default 'male',
  birth_year  integer not null,
  height_cm   numeric(5, 1) not null,
  -- Changed target ranges: {"<nutrient>": {"min": number|null, "max": number|null}}.
  targets     jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint ck_profiles_birth_year_range check (birth_year between 1900 and 2100),
  constraint ck_profiles_height_range check (height_cm between 80 and 260),
  constraint ck_profiles_targets_object check (jsonb_typeof(targets) = 'object')
);

-- Goal settings in force from a day on, so that a change does not rewrite earlier days.
create table calo.goals (
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  effective_from  date not null,
  mode            calo.goal_mode not null,
  adjust_pct      numeric(4, 1) not null,
  activity_factor numeric(4, 3) not null,
  protein_per_kg  numeric(3, 2) not null,
  fat_pct         numeric(4, 1) not null,
  created_at      timestamptz not null default now(),
  constraint pk_goals primary key (user_id, effective_from),
  constraint ck_goals_adjust_pct_range check (adjust_pct between 0 and 50),
  constraint ck_goals_activity_factor_range check (activity_factor between 1 and 2.5),
  constraint ck_goals_protein_per_kg_range check (protein_per_kg between 0.5 and 4),
  constraint ck_goals_fat_pct_range check (fat_pct between 10 and 60)
);

create trigger trg_foods_updated_at before update on calo.foods
  for each row execute function calo.fn_set_updated_at();
create trigger trg_templates_updated_at before update on calo.templates
  for each row execute function calo.fn_set_updated_at();
create trigger trg_profiles_updated_at before update on calo.profiles
  for each row execute function calo.fn_set_updated_at();

-- Row level security: the same four policies on every table.
do $$
declare
  t text;
begin
  foreach t in array array[
    'foods', 'day_portions', 'templates', 'template_items', 'weights', 'profiles', 'goals'
  ] loop
    execute format('alter table calo.%I enable row level security', t);
    execute format('revoke all on table calo.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table calo.%I to authenticated', t);
    execute format(
      'create policy %I on calo.%I for select to authenticated using ((select auth.uid()) = user_id)',
      t || ': select own rows', t);
    execute format(
      'create policy %I on calo.%I for insert to authenticated with check ((select auth.uid()) = user_id)',
      t || ': insert own rows', t);
    execute format(
      'create policy %I on calo.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t || ': update own rows', t);
    execute format(
      'create policy %I on calo.%I for delete to authenticated using ((select auth.uid()) = user_id)',
      t || ': delete own rows', t);
  end loop;
end;
$$;

-- Replaces all portions of one food on one day. Sending the same state again changes nothing.
create function calo.fn_save_food_day(p_day date, p_food_id uuid, p_portions jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from calo.day_portions
  where user_id = (select auth.uid()) and day = p_day and food_id = p_food_id;

  insert into calo.day_portions (day, food_id, quantity, expression, eaten_at)
  select p_day, p_food_id, p.quantity, p.expression, p.eaten_at
  from jsonb_to_recordset(p_portions)
    as p (quantity numeric, expression text, eaten_at timestamptz);
end;
$$;

-- Adds planned portions, for copying a day and for templates. A food that the day already has is
-- left alone, so tapping twice does not double it. Returns how many foods were added.
create function calo.fn_add_planned(p_day date, p_items jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into calo.day_portions (day, food_id, quantity)
  select p_day, i.food_id, sum(i.quantity)
  from jsonb_to_recordset(p_items) as i (food_id uuid, quantity numeric)
  where not exists (
    select 1 from calo.day_portions d
    where d.user_id = (select auth.uid()) and d.day = p_day and d.food_id = i.food_id
  )
  group by i.food_id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Creates the template, or replaces the items of the one with the same name.
create function calo.fn_save_template(p_name text, p_items jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into calo.templates (name) values (btrim(p_name))
  on conflict (user_id, name) do update set updated_at = now()
  returning id into v_id;

  delete from calo.template_items where template_id = v_id;
  insert into calo.template_items (template_id, food_id, quantity)
  select v_id, i.food_id, sum(i.quantity)
  from jsonb_to_recordset(p_items) as i (food_id uuid, quantity numeric)
  group by i.food_id;
  return v_id;
end;
$$;

-- Replaces every day that the file has, all or nothing.
create function calo.fn_import_portions(p_portions jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  delete from calo.day_portions
  where user_id = (select auth.uid())
    and day in (select distinct p.day from jsonb_to_recordset(p_portions) as p (day date));

  insert into calo.day_portions (day, food_id, quantity, expression, eaten_at)
  select p.day, p.food_id, p.quantity, p.expression, p.eaten_at
  from jsonb_to_recordset(p_portions)
    as p (day date, food_id uuid, quantity numeric, expression text, eaten_at timestamptz);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function calo.fn_set_updated_at() from public, anon, authenticated;
revoke all on function calo.fn_save_food_day(date, uuid, jsonb) from public, anon;
revoke all on function calo.fn_add_planned(date, jsonb) from public, anon;
revoke all on function calo.fn_save_template(text, jsonb) from public, anon;
revoke all on function calo.fn_import_portions(jsonb) from public, anon;
grant execute on function calo.fn_import_portions(jsonb) to authenticated;
grant execute on function calo.fn_save_food_day(date, uuid, jsonb) to authenticated;
grant execute on function calo.fn_add_planned(date, jsonb) to authenticated;
grant execute on function calo.fn_save_template(text, jsonb) to authenticated;

commit;
