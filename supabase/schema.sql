create extension if not exists postgis;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text, avatar_url text, city text,
  phone text unique, phone_verified_at timestamptz,
  created_at timestamptz default now());
create table phone_otps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  phone text not null, code_hash text not null,
  expires_at timestamptz not null, attempts int default 0,
  created_at timestamptz default now());
create table listings (
  id uuid primary key default gen_random_uuid(),
  site text not null check (site in ('books','vehicles')),
  seller_id uuid not null references auth.users on delete cascade,
  title text not null, description text, price numeric not null,
  negotiable boolean default true, images text[] default '{}', area text,
  status text default 'active' check (status in ('active','sold','hidden')),
  location geography(point,4326) not null,
  details jsonb default '{}',          -- books: author, isbn...  vehicles: type, year_bs, km...
  created_at timestamptz default now());
create index listings_geo on listings using gist (location);
create index listings_site on listings (site, status);

-- new user -> profile
create function handle_new_user() returns trigger language plpgsql security definer as $$
begin insert into profiles(id,name,avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- RLS
alter table profiles enable row level security;
alter table phone_otps enable row level security;   -- no policies: server (service role) only
alter table listings enable row level security;
create policy "own profile" on profiles for select using (auth.uid() = id);
create policy "edit own profile" on profiles for update using (auth.uid() = id);
revoke update on profiles from authenticated;       -- users can NOT set phone / verified flag
grant update (name, avatar_url, city) on profiles to authenticated;
create policy "read active" on listings for select using (status = 'active' or seller_id = auth.uid());
create policy "verified sellers post" on listings for insert with check (
  auth.uid() = seller_id and exists (select 1 from profiles where id = auth.uid() and phone_verified_at is not null));
create policy "edit own" on listings for update using (auth.uid() = seller_id);
create policy "delete own" on listings for delete using (auth.uid() = seller_id);

-- nearest listings inside a radius, closest first
create function nearby_listings(p_site text, p_lat float8, p_lng float8, p_radius_km float8, p_limit int default 60)
returns table (id uuid, title text, price numeric, images text[], area text, details jsonb, distance_km float8, created_at timestamptz)
language sql stable as $$
  select l.id, l.title, l.price, l.images, l.area, l.details,
         st_distance(l.location, st_point(p_lng,p_lat)::geography)/1000, l.created_at
  from listings l
  where l.site = p_site and l.status = 'active'
    and st_dwithin(l.location, st_point(p_lng,p_lat)::geography, p_radius_km*1000)
  order by st_distance(l.location, st_point(p_lng,p_lat)::geography)
  limit p_limit $$;

-- seller number only for logged-in users (never in public HTML)
create function seller_phone(p_listing uuid) returns text language sql security definer as $$
  select p.phone from listings l join profiles p on p.id = l.seller_id
  where l.id = p_listing and auth.uid() is not null and p.phone_verified_at is not null $$;

-- images
insert into storage.buckets (id, name, public) values ('listing-images','listing-images',true);
create policy "upload own" on storage.objects for insert to authenticated
  with check (bucket_id='listing-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "read images" on storage.objects for select using (bucket_id='listing-images');
