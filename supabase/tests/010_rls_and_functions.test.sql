begin;
create extension if not exists pgtap with schema extensions;
set search_path = extensions, public;
select plan(17);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-00000000000a', 'a@example.test'),
  ('b0000000-0000-4000-8000-00000000000b', 'b@example.test');

select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'calo' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'every table has row level security');
select ok(not has_schema_privilege('anon', 'calo', 'usage'), 'anon cannot use the schema');

set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}';
insert into calo.foods (id, name, unit) values
  ('a1000000-0000-4000-8000-000000000001', 'Food A', 'lạng'),
  ('a1000000-0000-4000-8000-000000000002', 'Food A2', 'viên');
insert into calo.weights (day, kg) values ('2026-01-01', 70);

select lives_ok($$select calo.fn_save_food_day('2026-01-01', 'a1000000-0000-4000-8000-000000000001',
  '[{"quantity":0.62,"expression":null,"eaten_at":"2026-01-01T05:00:00Z"},{"quantity":0.63}]')$$, 'saves portions');
select lives_ok($$select calo.fn_save_food_day('2026-01-01', 'a1000000-0000-4000-8000-000000000001',
  '[{"quantity":0.62,"expression":null,"eaten_at":"2026-01-01T05:00:00Z"},{"quantity":0.63}]')$$, 'saves them again');
select is((select sum(quantity) from calo.day_portions), 1.25, 'saving twice does not double');
select is((select count(*)::int from calo.day_portions where eaten_at is null), 1, 'one portion is planned');

select is(calo.fn_add_planned('2026-01-01',
  '[{"food_id":"a1000000-0000-4000-8000-000000000001","quantity":9},{"food_id":"a1000000-0000-4000-8000-000000000002","quantity":4}]'),
  1, 'copying skips a food that the day already has');
select is((select sum(quantity) from calo.day_portions), 5.25, 'only the missing food is added');

select throws_ok($$select calo.fn_save_food_day('2026-01-01', 'a1000000-0000-4000-8000-000000000001',
  '[{"quantity":0}]')$$, '23514', null, 'a quantity of 0 is rejected');
select lives_ok($$select calo.fn_save_template('Pills', '[{"food_id":"a1000000-0000-4000-8000-000000000002","quantity":4}]')$$, 'saves a template');
select lives_ok($$select calo.fn_save_template('Pills', '[{"food_id":"a1000000-0000-4000-8000-000000000002","quantity":3}]')$$, 'replaces it');
select is((select sum(quantity) from calo.template_items), 3::numeric, 'the items are replaced');

set local request.jwt.claims = '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from calo.foods), 0, 'B does not see foods of A');
select is((select count(*)::int from calo.weights), 0, 'B does not see weights of A');
select throws_ok($$select calo.fn_save_food_day('2026-01-01', 'a1000000-0000-4000-8000-000000000001',
  '[{"quantity":1}]')$$, '23503', null, 'B cannot use a food of A');
select throws_ok($$insert into calo.foods (user_id, name, unit) values
  ('a0000000-0000-4000-8000-00000000000a', 'X', 'g')$$, '42501', null, 'B cannot write rows of A');

reset role;
delete from auth.users where id = 'a0000000-0000-4000-8000-00000000000a';
select is((select count(*)::int from calo.day_portions), 0, 'deleting the user deletes the data');

select * from finish();
rollback;
