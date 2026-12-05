-- المسار الذهبي لمكافآت المستويات: فقاعات وإطار ولقب جديدة + كود اشتراك PRO (نبض التفوق)
-- تغييرات إضافية فقط (لا حذف ولا تعديل لبيانات موجودة)

-- 1) عمود المسار في الكتالوج (free = المسار العادي، gold = المسار الذهبي)
alter table public.reward_catalog add column if not exists track text not null default 'free';

-- 1b) السماح بنوع جديد من المكافآت: code (كود يُستلم ولا يُفعَّل كزينة)
alter table public.reward_catalog drop constraint if exists reward_catalog_kind_check;
alter table public.reward_catalog add constraint reward_catalog_kind_check check (kind in ('title', 'bubble', 'frame', 'code'));

-- 2) مكافآت جديدة
insert into public.reward_catalog (id, kind, name, descr, min_level, sort, track) values
  ('b_aurora', 'bubble', 'فقاعة الشفق',        'فقاعة متحركة بتدرّج ألوان الشفق القطبي',                9,  18, 'gold'),
  ('b_royal',  'bubble', 'الفقاعة الملكية',    'شكل فقاعة مميز بحدود ذهبية ولمعة متحركة',               16, 19, 'gold'),
  ('f_elite',  'frame',  'إطار النخبة',        'إطار احترافي مزدوج بتوهّج ذهبي نابض',                   18, 20, 'gold'),
  ('t_pro',    'title',  'نخبة التفوق',        'لقب حصري لأصحاب الرتب العليا',                          20, 21, 'gold'),
  ('c_pro',    'code',   'كود اشتراك نبض التفوق', 'كود تفعيل اشتراك PRO مجاني، يُستلم مرة واحدة لكل حساب', 20, 22, 'gold')
on conflict (id) do nothing;

-- 3) جدول استلام الأكواد (مرة واحدة لكل مستخدم ولكل مكافأة)
create table if not exists public.reward_claims (
  user_id    uuid not null references auth.users(id) on delete cascade,
  reward_id  text not null references public.reward_catalog(id) on delete cascade,
  code       text not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, reward_id)
);
alter table public.reward_claims enable row level security;
revoke all on public.reward_claims from anon, authenticated;

-- 4) استلام كود المكافأة: يتحقق من المستوى ويولّد كود PRO صالحاً لمرة واحدة
create or replace function public.rewards_claim_code(p_id text)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare uid uuid := auth.uid(); r record; lv int; existing text; c text; tries int := 0;
begin
  if uid is null then raise exception 'auth'; end if;
  select * into r from reward_catalog where id = p_id and kind = 'code';
  if not found then raise exception 'bad item'; end if;
  perform pg_advisory_xact_lock(hashtext('rw_claim:' || uid::text || ':' || p_id));
  select code into existing from reward_claims where user_id = uid and reward_id = p_id;
  if existing is not null then return existing; end if;
  select (floor(sqrt(coalesce((select total from user_points where user_id = uid), 0) / 30.0)) + 1)::int into lv;
  if lv < r.min_level then raise exception 'locked'; end if;
  if exists (select 1 from pro_users where user_id = uid) then raise exception 'already_pro'; end if;
  loop
    c := upper(substr(replace(replace(replace(gen_random_uuid()::text, '-', ''), '0', '7'), '1', '8'), 1, 10));
    begin
      insert into pro_codes(code, note) values (c, 'reward:' || p_id || ':' || uid::text);
      exit;
    exception when unique_violation then
      tries := tries + 1; if tries > 5 then raise; end if;
    end;
  end loop;
  insert into reward_claims(user_id, reward_id, code) values (uid, p_id, c);
  return c;
end $$;

-- 5) أكوادي المستلمة (لإعادة عرض الكود وحالة تفعيله)
create or replace function public.rewards_my_claims()
returns table(reward_id text, code text, claimed_at timestamptz, redeemed boolean)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select c.reward_id, c.code, c.claimed_at, (p.used_by is not null)
  from reward_claims c left join pro_codes p on p.code = c.code
  where c.user_id = auth.uid()
$$;

revoke execute on function public.rewards_claim_code(text) from public, anon;
revoke execute on function public.rewards_my_claims() from public, anon;
grant execute on function public.rewards_claim_code(text) to authenticated;
grant execute on function public.rewards_my_claims() to authenticated;
