-- Safari Zoo Drive: online accounts and cloud-saved zoos.
-- Run this once in the SQL editor of a Supabase project (or any PostgreSQL database served by PostgREST).
--
-- Privacy by design: an account is only a made-up username and a password. No email, no real name,
-- no birthday, no chat. The only thing stored is the player's saved zoo.
-- Nobody can read the tables directly; the game can only call the functions at the bottom.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.zoo_players(
  id uuid primary key default gen_random_uuid(),
  username text not null,
  pass text not null,                       -- bcrypt hash, never the password itself
  save jsonb,
  xp integer not null default 0,
  animals integer not null default 0,
  fails integer not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists zoo_players_username on public.zoo_players (lower(username));
create table if not exists public.zoo_sessions(
  token_hash text primary key,              -- sha256 of the sign-in token kept on the player's device
  player_id uuid not null references public.zoo_players(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.zoo_players enable row level security;   -- no policies on purpose: direct access is refused
alter table public.zoo_sessions enable row level security;
revoke all on public.zoo_players, public.zoo_sessions from public;

create or replace function public.zoo_new_session(p_id uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(24), 'hex');
begin
  delete from zoo_sessions where player_id = p_id and created_at < now() - interval '180 days';
  insert into zoo_sessions(token_hash, player_id) values (encode(digest(t, 'sha256'), 'hex'), p_id);
  return t;
end $$;

create or replace function public.zoo_player(p_token text) returns uuid
language sql security definer stable set search_path = public, extensions as $$
  select player_id from zoo_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
$$;

-- make a new account
create or replace function public.zoo_signup(p_username text, p_password text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid;
begin
  if p_username is null or p_username !~ '^[A-Za-z][A-Za-z0-9]{2,23}$' then raise exception 'bad_username'; end if;
  if p_password is null or length(p_password) < 8 or length(p_password) > 72 then raise exception 'bad_password'; end if;
  if exists(select 1 from zoo_players where lower(username) = lower(p_username)) then raise exception 'taken'; end if;
  insert into zoo_players(username, pass) values (p_username, crypt(p_password, gen_salt('bf', 10))) returning id into v_id;
  return json_build_object('username', p_username, 'token', zoo_new_session(v_id));
end $$;

-- sign in. After 8 wrong passwords the account rests for 10 minutes.
create or replace function public.zoo_signin(p_username text, p_password text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare r zoo_players;
begin
  select * into r from zoo_players where lower(username) = lower(coalesce(p_username, ''));
  if not found then raise exception 'wrong'; end if;
  if r.locked_until is not null and r.locked_until > now() then raise exception 'locked'; end if;
  if r.pass <> crypt(coalesce(p_password, ''), r.pass) then
    update zoo_players set fails = fails + 1, locked_until = case when fails + 1 >= 8 then now() + interval '10 minutes' else null end where id = r.id;
    return json_build_object('error', 'wrong');   -- returned, not raised, so the wrong-password count is kept
  end if;
  update zoo_players set fails = 0, locked_until = null where id = r.id;
  return json_build_object('username', r.username, 'token', zoo_new_session(r.id));
end $$;

-- fetch the saved zoo
create or replace function public.zoo_load(p_token text) returns json
language plpgsql security definer stable set search_path = public, extensions as $$
declare r zoo_players;
begin
  select * into r from zoo_players where id = zoo_player(p_token);
  if not found then raise exception 'signed_out'; end if;
  return json_build_object('username', r.username, 'save', r.save, 'updated_at', r.updated_at);
end $$;

-- store the saved zoo (2 MB at most)
create or replace function public.zoo_save(p_token text, p_save jsonb, p_xp integer default 0, p_animals integer default 0) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid := zoo_player(p_token);
begin
  if v_id is null then raise exception 'signed_out'; end if;
  if p_save is null or pg_column_size(p_save) > 2097152 then raise exception 'too_big'; end if;
  update zoo_players set save = p_save, xp = greatest(0, coalesce(p_xp, 0)), animals = greatest(0, coalesce(p_animals, 0)), updated_at = now() where id = v_id;
  return json_build_object('ok', true, 'updated_at', now());
end $$;

create or replace function public.zoo_signout(p_token text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from zoo_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
$$;

-- erase the account and everything saved with it
create or replace function public.zoo_delete(p_token text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_id uuid := zoo_player(p_token);
begin
  if v_id is null then raise exception 'signed_out'; end if;
  delete from zoo_players where id = v_id;
  return json_build_object('ok', true);
end $$;

-- the ranger league table: made-up usernames and scores only
create or replace function public.zoo_top() returns table(username text, xp integer, animals integer)
language sql security definer stable set search_path = public, extensions as $$
  select username, xp, animals from zoo_players where save is not null order by xp desc, updated_at limit 20
$$;

revoke all on function public.zoo_new_session(uuid), public.zoo_player(text) from public;
do $$ begin
  if exists(select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.zoo_new_session(uuid), public.zoo_player(text) from anon, authenticated;
    grant execute on function public.zoo_signup(text, text), public.zoo_signin(text, text), public.zoo_load(text),
      public.zoo_save(text, jsonb, integer, integer), public.zoo_signout(text), public.zoo_delete(text), public.zoo_top() to anon, authenticated;
  end if;
end $$;
