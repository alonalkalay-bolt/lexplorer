-- Lexplorer initial schema
-- Run: supabase db push  (after supabase link)

-- ── Enable RLS on all tables ──────────────────────────────────────────────────

-- ── Users (mirror of auth.users with extra fields) ───────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  name        text,
  avatar_url  text,
  org_domain  text generated always as (split_part(email, '@', 2)) stored,
  created_at  timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Annotations ───────────────────────────────────────────────────────────────
create table public.annotations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  org_domain      text not null,
  visibility      text not null default 'personal' check (visibility in ('personal', 'org')),
  regulation_id   text not null,   -- 'gdpr', 'ai-act', 'dora', etc.
  target_type     text not null check (target_type in ('article', 'recital', 'annex')),
  target_id       text not null,   -- e.g. 'article-6'
  target_number   int  not null,
  type            text not null check (type in ('highlight', 'bookmark', 'note')),
  color           text,            -- highlight color
  selected_text   text,            -- highlighted text snippet
  note_content    jsonb,           -- TipTap rich text JSON
  labels          text[] default '{}',
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

alter table public.annotations enable row level security;

-- Users see own annotations + org annotations where visibility = 'org'
create policy "Read own or org annotations"
  on public.annotations for select
  using (
    auth.uid() = user_id
    or (
      visibility = 'org'
      and org_domain = (select org_domain from public.profiles where id = auth.uid())
    )
  );

create policy "Insert own annotations"
  on public.annotations for insert
  with check (auth.uid() = user_id);

create policy "Update own annotations"
  on public.annotations for update
  using (auth.uid() = user_id);

create policy "Delete own annotations"
  on public.annotations for delete
  using (auth.uid() = user_id);

create index idx_annotations_regulation on public.annotations(regulation_id, target_id);
create index idx_annotations_user       on public.annotations(user_id);
create index idx_annotations_org        on public.annotations(org_domain) where visibility = 'org';

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger annotations_updated_at
  before update on public.annotations
  for each row execute procedure public.set_updated_at();

-- ── Enterprise: Compliance records ───────────────────────────────────────────
create table public.compliance_records (
  id              uuid primary key default gen_random_uuid(),
  org_domain      text not null,
  regulation_id   text not null,
  article_id      text not null,
  status          text not null default 'not-started'
                  check (status in ('not-started', 'in-progress', 'gap', 'compliant')),
  notes           text,
  assignee_id     uuid references auth.users(id) on delete set null,
  due_date        date,
  updated_by      uuid references auth.users(id) on delete set null,
  updated_at      timestamptz default now(),
  unique(org_domain, regulation_id, article_id)
);

alter table public.compliance_records enable row level security;

create policy "Org members read compliance records"
  on public.compliance_records for select
  using (org_domain = (select org_domain from public.profiles where id = auth.uid()));

create policy "Org members write compliance records"
  on public.compliance_records for all
  using (org_domain = (select org_domain from public.profiles where id = auth.uid()));

create index idx_compliance_org on public.compliance_records(org_domain, regulation_id);

-- ── Enterprise: Action items ──────────────────────────────────────────────────
create table public.action_items (
  id                   uuid primary key default gen_random_uuid(),
  org_domain           text not null,
  annotation_id        uuid references public.annotations(id) on delete set null,
  compliance_record_id uuid references public.compliance_records(id) on delete set null,
  title                text not null,
  description          text,
  assignee_id          uuid references auth.users(id) on delete set null,
  due_date             date,
  status               text not null default 'open'
                       check (status in ('open', 'in-progress', 'done')),
  external_ref         text,   -- Jira key, Linear ID, etc.
  created_by           uuid references auth.users(id) on delete set null,
  created_at           timestamptz default now()
);

alter table public.action_items enable row level security;

create policy "Org members manage action items"
  on public.action_items for all
  using (org_domain = (select org_domain from public.profiles where id = auth.uid()));

create index idx_action_items_org on public.action_items(org_domain);
