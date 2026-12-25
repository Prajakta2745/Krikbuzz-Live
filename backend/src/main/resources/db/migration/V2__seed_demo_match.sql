-- Seed the always-live demo match and simulator lease row

INSERT INTO matches (
    id, title, team_a, team_b, status,
    current_innings, current_score, wickets, legal_balls,
    target, first_innings_score, max_overs, created_at
) VALUES (
    'demo',
    'IND vs AUS — Neon Trophy T20',
    'IND',
    'AUS',
    'LIVE',
    1,
    0,
    0,
    0,
    NULL,
    NULL,
    20,
    CURRENT_TIMESTAMP
) ON CONFLICT (id) DO NOTHING;

INSERT INTO simulator_locks (
    match_id, owner_id, locked_until, updated_at
) VALUES (
    'demo',
    'none',
    TIMESTAMP '1970-01-01 00:00:00',
    CURRENT_TIMESTAMP
) ON CONFLICT (match_id) DO NOTHING;
