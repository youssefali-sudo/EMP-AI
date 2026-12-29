-- EMP AI conversation-agent compatibility migration.
-- Run once in Supabase Dashboard > SQL Editor before using reasoner,
-- educator, or multiagent conversations with cloud sync.

alter table public.conversations
  drop constraint if exists conversations_agent_id_check;

alter table public.conversations
  add constraint conversations_agent_id_check
  check (agent_id in (
    'general',
    'developer',
    'researcher',
    'tutor',
    'writer',
    'analyst',
    'reasoner',
    'educator',
    'multiagent'
  ));
