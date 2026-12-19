-- The program gets two fields: the order of a block's games (`game_order`: the coach's, or random
-- for every block) and how a block ends (`block_mode`: by time, or by rounds, each game played
-- `rounds` times). A new squad starts with today's behaviour: the coach's order, by time.
-- `update_squad_config` stores any JSON object and the client fills the fields for rows written
-- before them, so nothing else changes.
-- NOT applied to project znhomweyvdkkhvgcnvdc: it waits for Antonio's yes.
create or replace function public.default_squad_config()
returns jsonb
language sql immutable
set search_path = public
as $$
  select jsonb_build_object(
    'difficulty', 3,
    'games', jsonb_build_array('stroop', 'gonogo', 'nback', 'flanker', 'math', 'trail'),
    'game_order', 'set',
    'block_mode', 'time',
    'block_duration_s', 90,
    'rounds', 2,
    'game_duration_s', 30,
    'time_pressure', true,
    'distractors', false,
    'penalty_on_error', true,
    'auto_adapt', false,
    'message', ''
  );
$$;
