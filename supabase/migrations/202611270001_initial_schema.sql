create extension if not exists pgcrypto;

create type public.account_role as enum ('customer', 'provider');
create type public.booking_status as enum (
  'requested',
  'confirmed',
  'in_progress',
  'awaiting_customer_approval',
  'completed',
  'cancelled'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role public.account_role not null default 'customer',
  phone text,
  city text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Fixr member'
    ),
    'customer'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references public.profiles (id) on delete set null,
  business_name text not null,
  trade text not null,
  description text not null default '',
  location text not null,
  avatar_url text,
  cover_url text,
  hourly_rate numeric(12, 2),
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.provider_photos (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  storage_path text not null,
  caption text,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (customer_id, provider_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (length(body) between 1 and 5000),
  attachment_path text,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete restrict,
  service_title text not null,
  service_address text not null,
  scheduled_for timestamptz not null,
  quoted_amount numeric(12, 2) not null check (quoted_amount >= 0),
  approved_amount numeric(12, 2) check (approved_amount >= 0),
  status public.booking_status not null default 'requested',
  scope_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review_text text not null default '',
  created_at timestamptz not null default now()
);

create table public.saved_providers (
  customer_id uuid not null references public.profiles (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (customer_id, provider_id)
);

create index providers_location_trade_idx on public.providers (location, trade);
create index conversations_customer_updated_idx on public.conversations (customer_id, created_at desc);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at);
create index bookings_customer_created_idx on public.bookings (customer_id, created_at desc);
create index bookings_provider_created_idx on public.bookings (provider_id, created_at desc);
create index reviews_provider_created_idx on public.reviews (provider_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.providers enable row level security;
alter table public.provider_photos enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.reviews enable row level security;
alter table public.saved_providers enable row level security;

create policy "Profiles are visible to signed-in users"
  on public.profiles for select to authenticated using (true);
create policy "Users create their own profile"
  on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update their own profile"
  on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Available providers are public"
  on public.providers for select using (is_available and verification_status = 'verified');
create policy "Provider owners read their listing"
  on public.providers for select to authenticated using (owner_id = auth.uid());
create policy "Provider owners update their listing"
  on public.providers for update to authenticated
  using (owner_id = auth.uid() and verification_status = 'pending')
  with check (
    owner_id = auth.uid()
    and verification_status = 'pending'
    and is_available = false
  );
create policy "Provider owners create their listing"
  on public.providers for insert to authenticated
  with check (
    owner_id = auth.uid()
    and verification_status = 'pending'
    and is_available = false
  );

create policy "Provider work photos are public"
  on public.provider_photos for select using (
    exists (select 1 from public.providers p where p.id = provider_id and p.is_available)
  );
create policy "Provider owners manage their work photos"
  on public.provider_photos for all to authenticated
  using (exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()));

create policy "Conversation participants read conversations"
  on public.conversations for select to authenticated
  using (customer_id = auth.uid() or exists (
    select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()
  ));
create policy "Customers start provider conversations"
  on public.conversations for insert to authenticated
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.providers p
      where p.id = provider_id and p.is_available and p.verification_status = 'verified'
    )
  );

create policy "Conversation participants read messages"
  on public.messages for select to authenticated
  using (exists (
    select 1
    from public.conversations c
    left join public.providers p on p.id = c.provider_id
    where c.id = conversation_id
      and (c.customer_id = auth.uid() or p.owner_id = auth.uid())
  ));
create policy "Participants send messages as themselves"
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1
      from public.conversations c
      left join public.providers p on p.id = c.provider_id
      where c.id = conversation_id
        and (c.customer_id = auth.uid() or p.owner_id = auth.uid())
    )
  );

create policy "Booking participants read bookings"
  on public.bookings for select to authenticated
  using (customer_id = auth.uid() or exists (
    select 1 from public.providers p where p.id = provider_id and p.owner_id = auth.uid()
  ));
create policy "Customers create their bookings"
  on public.bookings for insert to authenticated
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.providers p
      where p.id = provider_id and p.is_available and p.verification_status = 'verified'
    )
  );
create policy "Booking participants read booking events"
  on public.booking_events for select to authenticated
  using (exists (
    select 1
    from public.bookings b
    left join public.providers p on p.id = b.provider_id
    where b.id = booking_id
      and (b.customer_id = auth.uid() or p.owner_id = auth.uid())
  ));
create policy "Booking participants record events"
  on public.booking_events for insert to authenticated
  with check (
    actor_id = auth.uid()
    and exists (
      select 1
      from public.bookings b
      left join public.providers p on p.id = b.provider_id
      where b.id = booking_id
        and (b.customer_id = auth.uid() or p.owner_id = auth.uid())
    )
  );

create policy "Reviews are public"
  on public.reviews for select using (true);
create policy "Customers review their own completed bookings"
  on public.reviews for insert to authenticated
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and b.customer_id = auth.uid()
        and b.provider_id = reviews.provider_id
        and b.status = 'completed'
    )
  );

create policy "Customers manage saved providers"
  on public.saved_providers for all to authenticated
  using (customer_id = auth.uid())
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.providers p
      where p.id = provider_id and p.is_available and p.verification_status = 'verified'
    )
  );
