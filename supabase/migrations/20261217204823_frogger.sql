-- SPEC frogger: juego real Frogger y política de insert ampliada.

insert into public.games (id, title, short, long, cat, cover, color, sort_order) values
  ('frogger', 'FROGGER',
   'Cruza la carretera y el río sin convertirte en papilla.',
   'Guía a tu rana a través de una carretera repleta de coches y un río de troncos y tortugas flotantes. Llena las cinco bocas del otro lado para completar la ronda; cada nivel acelera el tráfico y acorta el tiempo. Tres vidas y mucho asfalto por delante.',
   'ARCADE', 'cover-frogger', 'green', 4);

-- Cada juego real nuevo añade su id a esta lista.
alter policy "scores_insert_real_games" on public.scores
  with check (game_id in ('asteroids', 'tetris', 'arkanoid', 'snake', 'frogger'));
