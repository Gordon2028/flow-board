-- Let signed-in users edit a card's assignee (insert/select were already granted), and cap its length.
grant update (assignee) on public.cards to authenticated;
alter table public.cards add constraint cards_assignee_len check (char_length(assignee) <= 80);
