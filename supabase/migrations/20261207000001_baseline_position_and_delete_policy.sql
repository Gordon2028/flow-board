-- Earlier changes, recorded for reproducibility.
alter table public.cards add column position double precision not null default 0;
update public.cards c set position = r.rn * 1000
from (select id, row_number() over (partition by board_id, "column" order by created_at) rn from public.cards) r
where r.id = c.id;

create policy boards_delete_own on public.boards
  for delete using ((select auth.uid()) = created_by);

grant update (position) on public.cards to authenticated;
