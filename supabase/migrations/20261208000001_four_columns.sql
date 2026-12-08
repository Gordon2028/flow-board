-- Boards now have four columns: Backlog, In Progress, In Review, Done.
-- 'todo' is renamed to 'backlog'; 'review' is new. Existing cards keep their place.

alter table public.cards drop constraint cards_column_check;

update public.cards set "column" = 'backlog' where "column" = 'todo';

alter table public.cards
  add constraint cards_column_check
  check ("column" = any (array['backlog', 'in-progress', 'review', 'done']));

alter table public.cards alter column "column" set default 'backlog';
