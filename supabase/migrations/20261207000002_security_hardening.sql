-- Remove anonymous access and unneeded privileges
revoke all on public.boards from anon;
revoke all on public.cards  from anon;
revoke truncate, trigger, references on public.boards from authenticated;
revoke truncate, trigger, references on public.cards  from authenticated;

-- Only the board name stays editable (stops ownership theft via created_by)
revoke update on public.boards from authenticated;
grant  update (name) on public.boards to authenticated;

-- Delete policy for signed-in users only
drop policy boards_delete_own on public.boards;
create policy boards_delete_own on public.boards
  for delete to authenticated using ((select auth.uid()) = created_by);

-- Size limits
alter table public.boards add constraint boards_name_len check (char_length(name) <= 80);
alter table public.cards  add constraint cards_title_len check (char_length(title) <= 200);
alter table public.cards  add constraint cards_description_len check (char_length(description) <= 5000);
alter table public.cards  add constraint cards_labels_len check (char_length(array_to_string(labels, ',')) <= 150);
