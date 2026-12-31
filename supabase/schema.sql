-- Run this in your Supabase SQL Editor to enable cloud conversation history.

create table if not exists public.conversations (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  fal_conversation_id text,
  active_response_id text,
  messages jsonb not null default '[]'::jsonb,
  updated_at bigint not null
);

alter table public.conversations enable row level security;

create policy "Users can read their own conversations"
  on public.conversations
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own conversations"
  on public.conversations
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own conversations"
  on public.conversations
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own conversations"
  on public.conversations
  for delete
  using (auth.uid() = user_id);
