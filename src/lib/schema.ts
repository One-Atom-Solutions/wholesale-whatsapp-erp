// Postgres schema. Money is whole rupees. Every shop-owned row carries tenant_id.
export const schema = `
create table if not exists tenants (
  id serial primary key,
  name text not null,
  slug text not null unique
);
create table if not exists products (
  id serial primary key,
  tenant_id int not null references tenants(id),
  name text not null,
  price int not null check (price >= 0),
  cost int not null default 0 check (cost >= 0),
  stock int not null default 0 check (stock >= 0),
  low_stock_at int not null default 0 check (low_stock_at >= 0),
  created_at timestamptz not null default now()
);
create unique index if not exists products_name on products (tenant_id, lower(name));
create table if not exists stock_moves (
  id serial primary key,
  product_id int not null references products(id),
  qty int not null,
  created_at timestamptz not null default now()
);
create table if not exists users (
  id serial primary key,
  tenant_id int not null references tenants(id),
  name text not null,
  phone text not null unique,
  password_hash text not null,
  role text not null check (role in ('owner', 'staff')),
  active boolean not null default true,
  failed_logins int not null default 0,
  locked_until timestamptz
);
create table if not exists sessions (
  token_hash text primary key,
  user_id int not null references users(id),
  expires_at timestamptz not null
);
create table if not exists customers (
  id serial primary key,
  tenant_id int not null references tenants(id),
  name text not null
);
create unique index if not exists customers_name on customers (tenant_id, lower(name));
create table if not exists bills (
  id serial primary key,
  tenant_id int not null references tenants(id),
  number int not null,
  request_id text not null,
  customer_id int references customers(id),
  total int not null check (total >= 0),
  paid int not null check (paid >= 0 and paid <= total),
  created_by int not null references users(id),
  created_at timestamptz not null default now(),
  unique (tenant_id, number),
  unique (tenant_id, request_id)
);
create table if not exists bill_items (
  id serial primary key,
  bill_id int not null references bills(id),
  product_id int not null references products(id),
  name text not null,
  qty int not null check (qty > 0),
  price int not null check (price >= 0)
);
create table if not exists khata_payments (
  id serial primary key,
  tenant_id int not null references tenants(id),
  customer_id int not null references customers(id),
  amount int not null check (amount > 0),
  created_by int not null references users(id),
  created_at timestamptz not null default now()
);
alter table bills add column if not exists cancelled_at timestamptz;
create table if not exists returns (
  id serial primary key,
  tenant_id int not null references tenants(id),
  bill_id int not null references bills(id),
  request_id text not null,
  amount int not null check (amount >= 0),
  udhaar_cut int not null check (udhaar_cut >= 0 and udhaar_cut <= amount),
  created_by int not null references users(id),
  created_at timestamptz not null default now(),
  unique (tenant_id, request_id)
);
create table if not exists return_items (
  id serial primary key,
  return_id int not null references returns(id),
  bill_item_id int not null references bill_items(id),
  qty int not null check (qty > 0)
);
alter table tenants add column if not exists whatsapp text;
create table if not exists contacts (
  id serial primary key,
  tenant_id int not null references tenants(id),
  wa_id text not null,
  phone text,
  name text not null,
  unique (tenant_id, wa_id)
);
create table if not exists conversations (
  id serial primary key,
  tenant_id int not null references tenants(id),
  contact_id int unique references contacts(id),
  unread int not null default 0,
  last_at timestamptz not null default now()
);
create table if not exists visitors (
  token_hash text primary key,
  conversation_id int not null references conversations(id)
);
create table if not exists messages (
  id serial primary key,
  conversation_id int not null references conversations(id),
  sender text not null check (sender in ('customer', 'ai', 'staff')),
  channel text not null check (channel in ('portal', 'whatsapp')),
  body text not null,
  wa_message_id text,
  created_at timestamptz not null default now(),
  unique (conversation_id, wa_message_id)
);
create table if not exists link_tokens (
  token_hash text primary key,
  contact_id int not null references contacts(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table conversations add column if not exists needs_staff boolean not null default false;
alter table conversations add column if not exists shop_seen int not null default 0;
alter table conversations add column if not exists customer_seen int not null default 0;
alter table tenants add column if not exists active boolean not null default true;
alter table tenants add column if not exists plan text not null default 'trial';
alter table tenants add column if not exists custom_replies int not null default 0;
alter table tenants add column if not exists ai_used int not null default 0;
alter table tenants add column if not exists period_end timestamptz not null default (now() + interval '14 days');
create table if not exists payments (
  id serial primary key,
  tenant_id int not null references tenants(id),
  request_id text not null,
  amount int not null check (amount > 0),
  method text not null,
  reference text not null default '',
  plan text not null,
  replies int not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, request_id)
);
create table if not exists admin_sessions (token_hash text primary key, expires_at timestamptz not null);
create table if not exists admin_lock (id int primary key, failed int not null default 0, locked_until timestamptz);
create table if not exists orders (
  id serial primary key,
  tenant_id int not null references tenants(id),
  conversation_id int references conversations(id) on delete set null,
  status text not null default 'new',
  items jsonb not null,
  total int not null,
  bill_id int references bills(id),
  created_at timestamptz not null default now()
);
create table if not exists wa_accounts (
  tenant_id int primary key references tenants(id),
  phone_number_id text not null unique,
  token text not null,
  created_at timestamptz not null default now()
);
alter table tenants add column if not exists theme text;
alter table tenants add column if not exists logo text;
alter table conversations add column if not exists ai_tried int not null default 0;
alter table tenants add column if not exists learned_at timestamptz;
alter table tenants add column if not exists learned_upto int not null default 0;
create table if not exists facts (
  id serial primary key,
  tenant_id int not null references tenants(id),
  question text not null,
  answer text not null,
  status text not null default 'new' check (status in ('new', 'on', 'off')),
  created_at timestamptz not null default now()
);
-- earlier builds inserted shop 1 by hand; keep the id counter ahead of it
select setval(pg_get_serial_sequence('tenants', 'id'), coalesce((select max(id) from tenants), 0) + 1, false);
`;
