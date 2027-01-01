-- ============================================================================
--  FESTIKIVU 🇨🇩 — Schéma de base de données (PostgreSQL / Supabase)
--  Plateforme de réservation des services de cérémonie en RD Congo
--  (mariage, dot, réunion, conférence, anniversaire, baptême, graduation...)
--
--  À exécuter dans : Supabase Studio → SQL Editor → New query → Run
--  Le script est idempotent : il peut être rejoué sans tout réinstaller.
--
--  Contact admin : +243 976 459 970
-- ============================================================================

-- Extensions ----------------------------------------------------------------
create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "unaccent";   -- recherche sans accents (optionnel)

-- ============================================================================
-- 1. TYPES ÉNUMÉRÉS
-- ============================================================================

do $$ begin
  create type provider_status as enum ('pending', 'approved', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_approval_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

-- Opérateurs Mobile Money de la RDC
do $$ begin
  create type payment_method as enum ('M-Pesa', 'Orange Money', 'Airtel Money');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payout_status as enum ('pending', 'processing', 'processed', 'paid', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type chat_role as enum ('client', 'provider', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type activity_type as enum (
    'provider_register',
    'service_submit',
    'service_approve',
    'service_reject',
    'booking_created',
    'payout_request'
  );
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2.1 Comptes prestataires (inscription obligatoire avant connexion) --------
create table if not exists public.providers (
  id             text primary key default gen_random_uuid()::text,
  user_id        uuid unique references auth.users (id) on delete set null,
  name           text        not null unique,            -- raison sociale / nom commercial
  contact_person text        not null,
  phone          text        not null,                   -- +243 ...
  whatsapp       text,
  email          text,
  city           text        not null,                   -- Goma, Kinshasa, Bukavu...
  location       text,                                   -- commune / quartier
  category       text        not null,                   -- id de catégorie
  experience     text,
  bio            text,
  rccm           text,                                   -- registre du commerce RDC
  id_nat         text,                                   -- identification nationale
  status         provider_status      not null default 'pending',
  rating         numeric(3,2)         not null default 5.00 check (rating between 0 and 5),
  reviews_count  integer              not null default 0,
  verified       boolean              not null default false,
  avatar         text,
  admin_notes    text,
  payout_method  payment_method,                         -- canal de retrait préféré
  payout_number  text,                                   -- numéro Mobile Money de retrait
  registered_at  timestamptz          not null default now(),
  created_at     timestamptz          not null default now(),
  updated_at     timestamptz          not null default now()
);

create index if not exists providers_status_idx  on public.providers (status);
create index if not exists providers_city_idx    on public.providers (city);
alter table public.providers add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists providers_category_idx on public.providers (category);
create unique index if not exists providers_user_id_idx on public.providers (user_id) where user_id is not null;

-- Profils applicatifs : le rôle est posé côté serveur et jamais dérivé des
-- métadonnées choisies par le navigateur. Une inscription publique est client
-- par défaut ; seul le parcours prestataire authentifié peut lier un provider.
create table if not exists public.user_profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  role         text not null default 'customer' check (role in ('customer', 'provider')),
  display_name text,
  phone        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists user_profiles_role_idx on public.user_profiles (role);

-- 2.2 Prestations / services publiés (soumis à approbation admin) -----------
create table if not exists public.services (
  id                    text primary key default gen_random_uuid()::text,
  provider_id           text     references public.providers (id) on delete cascade,
  provider_name         text        not null,             -- dénormalisé pour l'affichage
  name                  text        not null,
  category              text        not null,
  description           text        not null default '',
  long_description      text        not null default '',
  price                 numeric(12,2) not null default 0 check (price >= 0),   -- USD
  price_unit            text        not null default 'la prestation',          -- 'par invité', 'par jour'...
  duration              integer     not null default 240,                      -- minutes
  rating                numeric(3,2) not null default 5.00 check (rating between 0 and 5),
  reviews               integer     not null default 0,
  image                 text,
  images                text[]      not null default '{}',
  city                  text        not null,
  location              text,
  features              text[]      not null default '{}',
  event_types           text[]      not null default '{}',                     -- mariage, dot, conférence...
  capacity              integer,
  popular               boolean     not null default false,
  instant               boolean     not null default false,                    -- réservation instantanée
  paused                boolean     not null default false,                    -- masquée du catalogue client
  is_custom             boolean     not null default false,                    -- créée depuis l'espace prestataire
  admin_approval_status admin_approval_status not null default 'pending',
  admin_feedback        text,
  is_deleted            boolean     not null default false,                    -- suppression logique par l'admin
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index if not exists services_provider_idx    on public.services (provider_id);
create index if not exists services_category_idx    on public.services (category);
create index if not exists services_city_idx        on public.services (city);
create index if not exists services_approval_idx    on public.services (admin_approval_status);

-- Vitrine publique : vue à colonnes explicites pour autoriser une lecture
-- anon sans exposer feedback admin, coordonnées privées ou identifiants Auth.
-- La vue filtre elle-même les lignes, car son propriétaire contourne la RLS.
drop view if exists public.services_public;
create view public.services_public with (security_barrier = true) as
select
  s.id,
  coalesce(p.name, s.provider_name) as provider_name,
  s.name,
  s.category,
  s.description,
  s.long_description,
  s.price,
  s.price_unit,
  s.duration,
  s.rating,
  s.reviews,
  s.image,
  s.images,
  s.city,
  s.location,
  s.features,
  s.popular,
  s.instant,
  s.is_custom,
  s.admin_approval_status,
  p.avatar as provider_avatar,
  p.verified as provider_verified,
  p.experience as provider_experience,
  p.rating as provider_rating,
  (p.user_id is not null) as bookable,
  s.created_at
from public.services s
left join public.providers p on p.id = s.provider_id
where s.admin_approval_status = 'approved'
  and s.is_deleted = false
  and s.paused = false
  and (p.id is null or p.status = 'approved');

-- 2.3 Cérémonies créées par les clients -------------------------------------
create table if not exists public.ceremony_events (
  id         text primary key default gen_random_uuid()::text,
  customer_user_id uuid references auth.users (id) on delete set null,
  type       text        not null,                       -- id du type de cérémonie
  title      text        not null,
  date       date        not null,
  time       time        not null default '10:00',
  city       text        not null,
  venue      text,
  guests     integer     not null default 100 check (guests > 0),
  budget     numeric(12,2) not null default 0,           -- USD, 0 = non défini
  notes      text,
  customer_name  text,
  customer_phone text,
  created_at timestamptz not null default now()
);

alter table public.ceremony_events add column if not exists customer_user_id uuid references auth.users (id) on delete set null;
create index if not exists ceremony_events_date_idx on public.ceremony_events (date);
create index if not exists ceremony_events_customer_idx on public.ceremony_events (customer_user_id);

-- 2.4 Réservations ------------------------------------------------------------
create table if not exists public.bookings (
  id              text primary key default gen_random_uuid()::text,
  customer_user_id uuid references auth.users (id) on delete set null,
  event_id        text     references public.ceremony_events (id) on delete set null,
  service_id      text     references public.services (id) on delete set null,
  provider_id     text     references public.providers (id) on delete set null,
  service_name    text        not null,
  service_image   text,
  service_category text,
  provider_name   text        not null,
  date            date        not null,
  time            time        not null default '10:00',
  duration        integer     not null default 240,
  price           numeric(12,2) not null default 0,       -- total USD
  deposit         numeric(12,2) not null default 0,       -- acompte payé USD (50%)
  payment_method  payment_method not null default 'M-Pesa',
  status          booking_status not null default 'pending',
  customer_name   text        not null,
  customer_phone  text        not null,
  customer_email  text,
  location        text,
  city            text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

alter table public.bookings add column if not exists deposit_due numeric(12,2) not null default 0;
alter table public.bookings add column if not exists payment_verified boolean not null default false;
alter table public.bookings add column if not exists payment_reference text;
alter table public.bookings add column if not exists payment_verified_at timestamptz;

create index if not exists bookings_service_idx  on public.bookings (service_id);
create index if not exists bookings_provider_idx on public.bookings (provider_id);
create index if not exists bookings_status_idx   on public.bookings (status);
alter table public.bookings add column if not exists customer_user_id uuid references auth.users (id) on delete set null;
create index if not exists bookings_date_idx     on public.bookings (date);
create index if not exists bookings_customer_idx on public.bookings (customer_user_id);

-- Paiement direct au prestataire + commission plateforme (paiement sur le
-- compte de réception déclaré à l'inscription ; répartition interne 4 % / 96 %,
-- jamais affichée dans l'interface — voir src/lib/commission.ts).
-- Idempotent : ADD COLUMN IF NOT EXISTS.
alter table public.bookings add column if not exists provider_payout_method text;
alter table public.bookings add column if not exists provider_payout_number text;
alter table public.bookings add column if not exists commission_rate numeric(6,4) not null default 0.04;
alter table public.bookings add column if not exists platform_fee  numeric(12,2) not null default 0;  -- 4 % du paiement
alter table public.bookings add column if not exists provider_net  numeric(12,2) not null default 0;  -- 96 % du paiement

-- 2.5 Panier multi-prestations (devis global) --------------------------------
create table if not exists public.cart_items (
  id         text primary key default gen_random_uuid()::text,
  user_id    uuid references auth.users (id) on delete cascade,
  session_id text,                                        -- compatibilité ancienne session locale, non utilisée pour l'autorisation
  service_id text     references public.services (id) on delete cascade,
  date       date        not null,
  time       time        not null default '10:00',
  notes      text,
  created_at timestamptz not null default now()
);

alter table public.cart_items add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.cart_items alter column session_id drop not null;
create index if not exists cart_items_session_idx on public.cart_items (session_id);
create index if not exists cart_items_user_idx on public.cart_items (user_id);

-- 2.6 Devis pro-forma & factures d'acompte -----------------------------------
create table if not exists public.quotes (
  id             text primary key default gen_random_uuid()::text,
  customer_user_id uuid references auth.users (id) on delete set null,
  quote_number   text        not null unique,             -- ex. DEV-2026-0001
  kind           text        not null default 'devis' check (kind in ('devis', 'facture')),
  session_id     text,
  customer_name  text        not null,
  customer_phone text        not null,
  customer_email text,
  ceremony_type  text,
  ceremony_date  date,
  city           text,
  items          jsonb       not null default '[]',       -- lignes du devis (prestations)
  subtotal       numeric(12,2) not null default 0,        -- USD
  discount       numeric(12,2) not null default 0,        -- USD
  total          numeric(12,2) not null default 0,        -- USD
  deposit        numeric(12,2) not null default 0,        -- acompte 50%
  balance        numeric(12,2) not null default 0,        -- solde à régler
  payment_method payment_method not null default 'M-Pesa',
  notes          text,
  date           date        not null default current_date,
  valid_until    date,
  created_at     timestamptz not null default now()
);

alter table public.quotes add column if not exists customer_user_id uuid references auth.users (id) on delete set null;
create index if not exists quotes_customer_idx on public.quotes (customer_phone);
create index if not exists quotes_user_idx on public.quotes (customer_user_id);

-- 2.7 Messagerie (client ↔ prestataire ↔ admin) ------------------------------
create table if not exists public.messages (
  id         text primary key default gen_random_uuid()::text,
  sender_user_id    uuid references auth.users (id) on delete set null,
  recipient_user_id uuid references auth.users (id) on delete set null,
  thread_id  text        not null,                        -- identifiant d'affichage ; jamais une preuve d'accès
  from_role  chat_role   not null,
  from_name  text        not null,
  to_role    chat_role   not null,
  to_name    text        not null,
  content    text        not null,
  booking_id text     references public.bookings (id) on delete set null,
  service_id text     references public.services (id) on delete set null,
  read       boolean     not null default false,
  created_at timestamptz not null default now()
);

create index if not exists messages_thread_idx on public.messages (thread_id, created_at desc);
alter table public.messages add column if not exists sender_user_id uuid references auth.users (id) on delete set null;
alter table public.messages add column if not exists recipient_user_id uuid references auth.users (id) on delete set null;
create index if not exists messages_unread_idx on public.messages (read) where read = false;
create index if not exists messages_sender_user_idx on public.messages (sender_user_id);
create index if not exists messages_recipient_user_idx on public.messages (recipient_user_id);

-- 2.8 Demandes de retrait Mobile Money ---------------------------------------
create table if not exists public.payout_requests (
  id             text primary key default gen_random_uuid()::text,
  provider_id    text     references public.providers (id) on delete cascade,
  provider_name  text        not null,
  amount_usd     numeric(12,2) not null check (amount_usd > 0),
  amount_fc      numeric(14,2) not null default 0,        -- équivalent francs congolais
  method         payment_method not null,
  phone_number   text        not null,
  status         payout_status not null default 'pending',
  transaction_ref text,                                   -- référence opérateur (MPESA-..., OM-...)
  notes          text,
  admin_notes    text,
  requested_at   timestamptz not null default now(),
  processed_at   timestamptz
);

create index if not exists payouts_status_idx   on public.payout_requests (status);
create index if not exists payouts_provider_idx on public.payout_requests (provider_id);

-- 2.9 Journal d'activité de la plateforme ------------------------------------
create table if not exists public.activity_log (
  id          text primary key default gen_random_uuid()::text,
  type        activity_type not null,
  title       text        not null,
  description text,
  actor_role  chat_role   not null default 'admin',
  timestamp   timestamptz not null default now()
);

create index if not exists activity_log_ts_idx on public.activity_log (timestamp desc);

-- 2.10 Avis clients ------------------------------------------------------------
create table if not exists public.reviews (
  id            text primary key default gen_random_uuid()::text,
  service_id    text     references public.services (id) on delete cascade,
  provider_id   text     references public.providers (id) on delete cascade,
  author_name   text        not null,
  author_city   text,
  rating        integer     not null check (rating between 1 and 5),
  comment       text,
  event_type    text,
  created_at    timestamptz not null default now()
);

create index if not exists reviews_service_idx on public.reviews (service_id);

-- 2.11 Répartition des paiements & comptes de collecte plateforme ############
-- ⚠️ INTERNE — ne jamais exposer dans l'interface publique de la plateforme.
--
-- Règle : le paiement du client part DIRECTEMENT sur le numéro / compte que
-- le prestataire a fourni à son inscription (providers.payout_method /
-- providers.payout_number, instantané copié sur chaque réservation).
-- Sur chaque paiement, la plateforme prélève une commission de service de 4 %
-- (bookings.platform_fee) ; le solde (bookings.provider_net, 96 %) revient
-- au prestataire.

-- Colonnes de répartition sur les réservations (idempotent)
alter table public.bookings add column if not exists provider_payout_method text;
alter table public.bookings add column if not exists provider_payout_number text;
alter table public.bookings add column if not exists commission_rate numeric(6,4) not null default 0.04;
alter table public.bookings add column if not exists platform_fee    numeric(12,2) not null default 0;  -- 4 % du paiement
alter table public.bookings add column if not exists provider_net    numeric(12,2) not null default 0;  -- 96 % du paiement

-- Reprise des réservations enregistrées AVANT cette version (idempotent :
-- seules les lignes encore vides sont touchées, rien n'est écrasé au rejeu).
--   a) compte de réception : recopié depuis le profil du prestataire
update public.bookings b
   set provider_payout_method = p.payout_method::text,
       provider_payout_number = p.payout_number
  from public.providers p
 where p.id = b.provider_id
   and b.provider_payout_number is null
   and p.payout_number is not null;

--   b) répartition sur l'acompte déjà encaissé, même règle que
--      src/lib/commission.ts : commission = round(acompte × taux) au dollar
--      près, net = acompte − commission.
update public.bookings
   set platform_fee = round(deposit * commission_rate),
       provider_net = deposit - round(deposit * commission_rate)
 where deposit > 0
   and platform_fee = 0
   and provider_net = 0;

-- Comptes de collecte des commissions de la plateforme (usage admin/finance
-- uniquement — lecture réservée au rôle service, voir section RLS).
create table if not exists public.platform_accounts (
  id          text primary key default gen_random_uuid()::text,
  label       text not null,                        -- ex. 'Airtel Money', 'SMICO'
  channel     text not null,                        -- 'Mobile Money' | 'Banque'
  account_ref text not null unique,                 -- numéro / n° de compte de collecte
  currency    text not null default 'USD',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Les coordonnées de collecte ne sont pas préremplies : elles doivent être
-- vérifiées et saisies explicitement par l'administrateur avant tout usage.

-- ============================================================================
-- 3. TRIGGERS updated_at
-- ============================================================================

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$ begin
  create trigger providers_touch_updated_at before update on public.providers
    for each row execute function public.touch_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger services_touch_updated_at before update on public.services
    for each row execute function public.touch_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger bookings_touch_updated_at before update on public.bookings
    for each row execute function public.touch_updated_at();
exception when duplicate_object then null; end $$;

do $$ begin
  create trigger user_profiles_touch_updated_at before update on public.user_profiles
    for each row execute function public.touch_updated_at();
exception when duplicate_object then null; end $$;

-- Création d'un profil applicatif à l'inscription Auth. Le rôle est toujours
-- customer par défaut : aucun champ user_metadata fourni par le navigateur ne
-- peut accorder un rôle prestataire ou administrateur.
create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.user_profiles (user_id, display_name, phone)
  values (
    new.id,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(btrim(coalesce(new.phone, '')), '')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists auth_user_profile_created on auth.users;
create trigger auth_user_profile_created
  after insert on auth.users
  for each row execute function public.handle_auth_user_created();

-- Répare sans élévation les profils Auth créés avant l'installation du schéma.
insert into public.user_profiles (user_id, display_name, phone)
select u.id,
       nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
       nullif(btrim(coalesce(u.phone, '')), '')
  from auth.users u
on conflict (user_id) do nothing;

-- ============================================================================
-- 4. ROW LEVEL SECURITY
--    Défense en profondeur par propriétaire. L'application utilise les routes
--    serveur ; les rôles anon/authenticated n'ont pas de privilèges directs.
-- ============================================================================

alter table public.user_profiles   enable row level security;
alter table public.providers       enable row level security;
alter table public.services        enable row level security;
alter table public.ceremony_events enable row level security;
alter table public.bookings        enable row level security;
alter table public.cart_items      enable row level security;
alter table public.quotes          enable row level security;
alter table public.messages       enable row level security;
alter table public.payout_requests enable row level security;
alter table public.activity_log    enable row level security;
alter table public.reviews         enable row level security;
alter table public.platform_accounts enable row level security;

-- Profil Auth : lecture de son propre rôle uniquement, jamais d'auto-promotion.
drop policy if exists "user_profiles_self_read" on public.user_profiles;
create policy "user_profiles_self_read" on public.user_profiles
  for select using (user_id = (select auth.uid()));

-- Catalogue public et profil public (les routes API filtrent les colonnes
-- sensibles ; aucune lecture directe des tables n'est accordée aux visiteurs).
drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services
  for select using (
    admin_approval_status = 'approved'
    and is_deleted = false
    and paused = false
    and (provider_id is null or exists (
      select 1 from public.providers p
      where p.id = services.provider_id and p.status = 'approved'
    ))
  );

drop policy if exists "providers_public_read" on public.providers;
create policy "providers_public_read" on public.providers
  for select using (status = 'approved');

drop policy if exists "providers_owner_read" on public.providers;
create policy "providers_owner_read" on public.providers
  for select using (user_id = (select auth.uid()));

drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews for select using (true);

-- Réservations et cérémonies : uniquement le client concerné ou le propriétaire
-- du prestataire rattaché à la réservation.
drop policy if exists "bookings_auth_read" on public.bookings;
drop policy if exists "bookings_owner_read" on public.bookings;
create policy "bookings_owner_read" on public.bookings
  for select using (
    customer_user_id = (select auth.uid())
    or exists (
      select 1 from public.providers p
      where p.id = bookings.provider_id and p.user_id = (select auth.uid())
    )
  );

drop policy if exists "events_owner_read" on public.ceremony_events;
create policy "events_owner_read" on public.ceremony_events
  for select using (customer_user_id = (select auth.uid()));

-- Panier, devis, messagerie et retraits isolés par utilisateur propriétaire.
drop policy if exists "cart_items_owner_read" on public.cart_items;
create policy "cart_items_owner_read" on public.cart_items
  for select using (user_id = (select auth.uid()));

drop policy if exists "quotes_auth_read" on public.quotes;
drop policy if exists "quotes_owner_read" on public.quotes;
create policy "quotes_owner_read" on public.quotes
  for select using (customer_user_id = (select auth.uid()));

drop policy if exists "messages_auth_read" on public.messages;
drop policy if exists "messages_participant_read" on public.messages;
create policy "messages_participant_read" on public.messages
  for select using (
    sender_user_id = (select auth.uid())
    or recipient_user_id = (select auth.uid())
  );

drop policy if exists "payouts_auth_read" on public.payout_requests;
drop policy if exists "payouts_provider_read" on public.payout_requests;
create policy "payouts_provider_read" on public.payout_requests
  for select using (exists (
    select 1 from public.providers p
    where p.id = payout_requests.provider_id and p.user_id = (select auth.uid())
  ));

-- Les journaux et les comptes financiers de la plateforme sont réservés au
-- serveur ; aucun accès utilisateur direct n'est nécessaire.

-- Le client HTTP est cantonné au rôle service_role. Celui-ci n'est fourni qu'au
-- backend Next.js, jamais au navigateur.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'user_profiles', 'providers', 'services', 'ceremony_events', 'bookings',
    'cart_items', 'quotes', 'messages', 'payout_requests', 'activity_log',
    'reviews', 'platform_accounts'
  ] loop
    execute format('drop policy if exists %I on public.%I', 'service_role_all', table_name);
    execute format(
      'create policy %I on public.%I for all using (auth.role() = %L) with check (auth.role() = %L)',
      'service_role_all', table_name, 'service_role', 'service_role'
    );
  end loop;
end $$;

-- ============================================================================
-- 5. DONNÉES DE RÉFÉRENCE (provinces, catégories, types de cérémonie)
-- ============================================================================

create table if not exists public.categories (
  id    text primary key,
  name  text not null,
  icon  text,
  rank  integer not null default 0
);

create table if not exists public.cities (
  id       text primary key,
  name     text not null,
  province text not null
);

create table if not exists public.event_types (
  id    text primary key,
  label text not null,
  icon  text,
  descr text
);

insert into public.categories (id, name, icon, rank) values
  ('salles',      'Salles & Jardins',      '🏛️', 1),
  ('traiteur',    'Traiteur & Buffet',     '🍽️', 2),
  ('decoration',  'Décoration & Fleurs',   '💐', 3),
  ('sono',        'Sono & Lumière',        '🔊', 4),
  ('photo',       'Photo & Vidéo / Drone', '📸', 5),
  ('animation',   'Animation & MC',        '🎤', 6),
  ('beaute',      'Beauté & Coiffure',     '💄', 7),
  ('transport',   'Transport & Cortège',   '🚗', 8),
  ('gateaux',     'Gâteaux & Pièces montées', '🎂', 9),
  ('enfants',     'Animation Enfants',     '🧸', 10),
  ('materiel',    'Location Matériel',     '🪑', 11),
  ('securite',    'Sécurité & Protocole',  '🛡️', 12)
on conflict (id) do update set name = excluded.name, icon = excluded.icon, rank = excluded.rank;

insert into public.cities (id, name, province) values
  ('goma',        'Goma',        'Nord-Kivu'),
  ('bukavu',      'Bukavu',      'Sud-Kivu'),
  ('kinshasa',    'Kinshasa',    'Kinshasa'),
  ('lubumbashi',  'Lubumbashi',  'Haut-Katanga'),
  ('matadi',      'Matadi',      'Kongo Central'),
  ('bunia',       'Bunia',       'Ituri'),
  ('kolwezi',     'Kolwezi',     'Lualaba'),
  ('kananga',     'Kananga',     'Kasaï-Central'),
  ('mbuji-mayi',  'Mbuji-Mayi',  'Kasaï Oriental'),
  ('kisangani',   'Kisangani',   'Tshopo')
on conflict (id) do update set name = excluded.name, province = excluded.province;

insert into public.event_types (id, label, icon, descr) values
  ('mariage',     'Mariage',      '💍', 'Cérémonie civile, religieuse et réception'),
  ('dot',         'Dot',          '🎁', 'Cérémonie traditionnelle de remise de la dot'),
  ('conference',  'Conférence',   '🎙️', 'Séminaires, colloques et journées professionnelles'),
  ('reunion',     'Réunion',      '🤝', 'Réunions d''affaires et assemblées'),
  ('anniversaire','Anniversaire', '🎉', 'Fêtes d''anniversaire enfants et adultes'),
  ('bapteme',     'Baptême',      '🕊️', 'Baptême religieux et réception familiale'),
  ('graduation',  'Graduation',   '🎓', 'Remise de diplômes et soirées de promotion'),
  ('concert',     'Concert',      '🎶', 'Concerts, spectacles et festivals')
on conflict (id) do update set label = excluded.label, icon = excluded.icon, descr = excluded.descr;

alter table public.categories   enable row level security;
alter table public.cities       enable row level security;
alter table public.event_types  enable row level security;

drop policy if exists "ref_read" on public.categories;
create policy "ref_read" on public.categories for select using (true);
drop policy if exists "ref_read" on public.cities;
create policy "ref_read" on public.cities for select using (true);
drop policy if exists "ref_read" on public.event_types;
create policy "ref_read" on public.event_types for select using (true);

-- ============================================================================
-- Accès direct à l'API Supabase : les routes Next.js utilisent exclusivement
-- le rôle serveur et appliquent les rôles/propriétaires avant chaque lecture
-- ou écriture. Le navigateur ne reçoit jamais la clé service_role.
-- Ne révoque pas les privilèges d'autres objets du schéma public.
-- ============================================================================
do $$
declare
  object_name text;
  role_name text;
begin
  foreach object_name in array array[
    'user_profiles', 'providers', 'services', 'services_public', 'ceremony_events', 'bookings',
    'cart_items', 'quotes', 'messages', 'payout_requests', 'activity_log',
    'reviews', 'platform_accounts', 'categories', 'cities', 'event_types'
  ] loop
    execute format('revoke all privileges on table public.%I from public', object_name);
    foreach role_name in array array['anon', 'authenticated'] loop
      if exists (select 1 from pg_roles where rolname = role_name) then
        execute format('revoke all privileges on table public.%I from %I', object_name, role_name);
      end if;
    end loop;
    if exists (select 1 from pg_roles where rolname = 'service_role') then
      execute format('grant all privileges on table public.%I to service_role', object_name);
    end if;
  end loop;
end $$;

-- La vitrine anon passe uniquement par cette vue filtrée et sans champs privés.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'grant select on table public.services_public to anon';
  end if;
end $$;

-- ============================================================================
-- 6. FIN — vérification rapide
-- ============================================================================
-- select table_name from information_schema.tables
-- where table_schema = 'public' order by table_name;
--
-- Après un rejeu (les coordonnées de collecte ne sont pas préremplies) :
-- select table_name from information_schema.tables
--  where table_schema = 'public' and table_name = 'user_profiles';
-- select count(*) as profils from public.user_profiles; -- 0 avant les inscriptions
-- Les comptes financiers doivent être renseignés manuellement uniquement
-- après vérification par l'administrateur.
-- select count(*) filter (where deposit > 0 and platform_fee = 0 and provider_net = 0)
--   as a_reprendre from public.bookings;       -- attendu : 0
