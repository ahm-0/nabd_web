-- مكافآت المستويات v3: مسار PRO (علوي) + مسار مجاني (سفلي)، إطارات مزخرفة جديدة، لقبا «المتفوق» و«المتصدر»
-- المسار العلوي (track='pro') يتطلب اشتراك PRO (أي قسم) + بلوغ المستوى، ويُتحقق منه على الخادم عند التفعيل

-- 1) المسارات: free (مجاني) و pro (اشتراك PRO)
update public.reward_catalog set track = 'pro' where track = 'gold';
update public.reward_catalog set track = 'free' where id = 'c_pro';
alter table public.reward_catalog drop constraint if exists reward_catalog_track_check;
alter table public.reward_catalog add constraint reward_catalog_track_check check (track in ('free', 'pro'));

-- 2) تحديث الإطارات القائمة لتطابق التصاميم الجديدة (frames/*.svg)
update public.reward_catalog set name = 'إطار السداسي الفيروزي',  descr = 'حلقة فيروزية مضيئة وفوقها سداسي لامع' where id = 'f_silver';
update public.reward_catalog set name = 'إكليل الأوراق الذهبية',  descr = 'إكليل من أوراق الغار الذهبية يحيط بصورتك' where id = 'f_gold';
update public.reward_catalog set name = 'بريق الماس',             descr = 'حلقة زرقاء منقّطة وفوقها ماسة متلألئة' where id = 'f_diamond';
update public.reward_catalog set name = 'هالة المتفوق',           descr = 'هالة بنفسجية متوهجة بنجمة في الأعلى' where id = 'f_pulse';
update public.reward_catalog set name = 'إطار الكونكر الأسود الملكي', descr = 'إطار أسود بزخارف باروكية ذهبية وتاج ملكي', min_level = 22, track = 'pro' where id = 'f_conq';
update public.reward_catalog set name = 'إطار الأجنحة الذهبية VIP',  descr = 'تاج وأجنحة ذهبية مع لوحة VIP', min_level = 20, track = 'pro' where id = 'f_elite';
update public.reward_catalog set name = 'كود اشتراك نبض PRO', descr = 'كود تفعيل اشتراك PRO مجاني (قسم واحد: الإنكليزية أو العلوم)، يُستلم مرة واحدة لكل حساب' where id = 'c_pro';

-- 3) مكافآت جديدة
insert into public.reward_catalog (id, kind, name, descr, min_level, sort, track) values
  ('f_shield', 'frame', 'درع المتفوق',   'حلقة خضراء وفوقها درع بعلامة صح',       16, 23, 'free'),
  ('f_horns',  'frame', 'إكليل ذهبي',    'حلقة ذهبية منقّطة بقرنين مزخرفين',       8,  24, 'pro'),
  ('f_flame',  'frame', 'لهيب المسيطر',  'حلقة نارية وفوقها لهب متوهج',            17, 25, 'pro'),
  ('t_ace',    'title', 'المتفوق',       'لقب «المتفوق» بجانب اسمك',              6,  26, 'free'),
  ('t_top',    'title', 'المتصدر',       'لقب «المتصدر» بجانب اسمك',              11, 27, 'free')
on conflict (id) do nothing;

-- 4) هل المستخدم مشترك PRO (في أي قسم)؟
create or replace function public.rewards_is_pro()
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$ select exists (select 1 from pro_users where user_id = auth.uid()) $$;
revoke execute on function public.rewards_is_pro() from public, anon;
grant execute on function public.rewards_is_pro() to authenticated;

-- 5) التفعيل: مكافآت المسار العلوي تتطلب اشتراك PRO
create or replace function public.rewards_equip(p_kind text, p_id text)
returns void language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
declare uid uuid := auth.uid(); lv int; r record;
begin
 if uid is null then raise exception 'auth'; end if;
 if p_kind not in ('title','bubble','frame') then raise exception 'bad kind'; end if;
 if p_id is not null then
  select * into r from reward_catalog where id = p_id and kind = p_kind; if not found then raise exception 'bad item'; end if;
  select (floor(sqrt(coalesce((select total from user_points where user_id = uid),0)/30.0))+1)::int into lv;
  if lv < r.min_level then raise exception 'locked'; end if;
  if r.track = 'pro' and not exists (select 1 from pro_users where user_id = uid) then raise exception 'pro_required'; end if;
 end if;
 insert into user_cosmetics(user_id) values (uid) on conflict (user_id) do nothing;
 if p_kind = 'title' then update user_cosmetics set title = p_id, updated_at = now() where user_id = uid;
 elsif p_kind = 'bubble' then update user_cosmetics set bubble = p_id, updated_at = now() where user_id = uid;
 else update user_cosmetics set frame = p_id, updated_at = now() where user_id = uid; end if;
end $$;

-- 6) استلام الكود: يُمنع فقط إن كان المستخدم مشتركاً في القسمين معاً (الكود يفعّل قسماً واحداً)
create or replace function public.rewards_claim_code(p_id text)
returns text language plpgsql security definer set search_path to 'public', 'pg_temp'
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
  if (select count(distinct product) from pro_users where user_id = uid) >= 2 then raise exception 'already_pro'; end if;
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
