-- V3: Upgrade Krikbuzz Live for full scorecard, scorer/admin workspace, audit trail,
--     pitch map / wagon wheel coordinates, AI summaries, push notifications, and fixtures/series.

ALTER TABLE matches ADD COLUMN series_name VARCHAR(150);
ALTER TABLE matches ADD COLUMN venue VARCHAR(150);
ALTER TABLE matches ADD COLUMN match_date TIMESTAMP;
ALTER TABLE matches ADD COLUMN current_striker VARCHAR(120);
ALTER TABLE matches ADD COLUMN current_non_striker VARCHAR(120);
ALTER TABLE matches ADD COLUMN current_bowler VARCHAR(120);
ALTER TABLE matches ADD COLUMN result_text VARCHAR(200);

UPDATE matches
SET series_name = 'Neon Trophy T20 Series 2026',
    venue = 'Neon Arena, Mumbai',
    match_date = CURRENT_TIMESTAMP,
    current_striker = 'R. Sharma',
    current_non_striker = 'S. Gill',
    current_bowler = 'M. Starc'
WHERE id = 'demo';

ALTER TABLE balls ADD COLUMN non_striker VARCHAR(120);
ALTER TABLE balls ADD COLUMN pitch_x DOUBLE PRECISION;
ALTER TABLE balls ADD COLUMN pitch_y DOUBLE PRECISION;
ALTER TABLE balls ADD COLUMN wagon_angle DOUBLE PRECISION;
ALTER TABLE balls ADD COLUMN wagon_distance DOUBLE PRECISION;
ALTER TABLE balls ADD COLUMN is_undone BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE balls ADD COLUMN commentary_source VARCHAR(20) NOT NULL DEFAULT 'INSTANT';

CREATE INDEX idx_balls_match_active_seq ON balls (match_id, is_undone, seq);

CREATE TABLE scoring_audit_logs (
    id            VARCHAR(64)  PRIMARY KEY,
    match_id      VARCHAR(64)  NOT NULL,
    ball_id       VARCHAR(64),
    ball_seq      BIGINT,
    actor_user_id VARCHAR(64)  NOT NULL,
    actor_name    VARCHAR(120) NOT NULL,
    action        VARCHAR(40)  NOT NULL,
    details       TEXT         NOT NULL,
    created_at    TIMESTAMP    NOT NULL,
    CONSTRAINT fk_audit_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE
);

CREATE INDEX idx_audit_match_created ON scoring_audit_logs (match_id, created_at);

CREATE TABLE ai_summaries (
    id           VARCHAR(64) PRIMARY KEY,
    match_id     VARCHAR(64) NOT NULL,
    innings      INT         NOT NULL,
    summary_type VARCHAR(30) NOT NULL,
    content_json TEXT        NOT NULL,
    provider     VARCHAR(40) NOT NULL,
    created_at   TIMESTAMP   NOT NULL,
    CONSTRAINT fk_ai_summary_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE,
    CONSTRAINT uk_ai_summary_match_innings_type UNIQUE (match_id, innings, summary_type)
);

CREATE TABLE push_subscriptions (
    id             VARCHAR(64)  PRIMARY KEY,
    user_id        VARCHAR(64),
    match_id       VARCHAR(64)  NOT NULL,
    endpoint       TEXT         NOT NULL,
    endpoint_hash  VARCHAR(64)  NOT NULL,
    p256dh         VARCHAR(255),
    auth_key       VARCHAR(255),
    events_enabled BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP    NOT NULL,
    CONSTRAINT uk_push_endpoint_hash UNIQUE (endpoint_hash)
);

CREATE INDEX idx_push_match ON push_subscriptions (match_id, events_enabled);

CREATE TABLE notification_events (
    id         VARCHAR(64)  PRIMARY KEY,
    match_id   VARCHAR(64)  NOT NULL,
    event_key  VARCHAR(160) NOT NULL,
    event_type VARCHAR(40)  NOT NULL,
    title      VARCHAR(160) NOT NULL,
    body       VARCHAR(400) NOT NULL,
    created_at TIMESTAMP    NOT NULL,
    CONSTRAINT fk_notif_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE,
    CONSTRAINT uk_notif_event_key UNIQUE (event_key)
);

CREATE INDEX idx_notif_match_created ON notification_events (match_id, created_at);

-- Seed additional series fixtures & completed match for Home / Fixtures / Series views
INSERT INTO matches (
    id, title, team_a, team_b, status,
    current_innings, current_score, wickets, legal_balls,
    target, first_innings_score, max_overs,
    series_name, venue, match_date, result_text, created_at
) VALUES (
    'fixture-ind-eng-1',
    'IND vs ENG — Champions T20 Opener',
    'IND', 'ENG', 'UPCOMING',
    1, 0, 0, 0, NULL, NULL, 20,
    'Champions T20 Cup 2026', 'M. Chinnaswamy Stadium, Bengaluru',
    CURRENT_TIMESTAMP + INTERVAL '1' DAY, NULL, CURRENT_TIMESTAMP
) ON CONFLICT (id) DO NOTHING;

INSERT INTO matches (
    id, title, team_a, team_b, status,
    current_innings, current_score, wickets, legal_balls,
    target, first_innings_score, max_overs,
    series_name, venue, match_date, result_text, created_at
) VALUES (
    'fixture-aus-sa-2',
    'AUS vs SA — Southern Clash T20',
    'AUS', 'SA', 'UPCOMING',
    1, 0, 0, 0, NULL, NULL, 20,
    'Champions T20 Cup 2026', 'MCG, Melbourne',
    CURRENT_TIMESTAMP + INTERVAL '2' DAY, NULL, CURRENT_TIMESTAMP
) ON CONFLICT (id) DO NOTHING;

INSERT INTO matches (
    id, title, team_a, team_b, status,
    current_innings, current_score, wickets, legal_balls,
    target, first_innings_score, max_overs,
    series_name, venue, match_date, result_text, created_at
) VALUES (
    'fixture-nz-pak-3',
    'NZ vs PAK — Night Lights T20',
    'NZ', 'PAK', 'UPCOMING',
    1, 0, 0, 0, NULL, NULL, 20,
    'Neon Trophy T20 Series 2026', 'Eden Park, Auckland',
    CURRENT_TIMESTAMP + INTERVAL '3' DAY, NULL, CURRENT_TIMESTAMP
) ON CONFLICT (id) DO NOTHING;

INSERT INTO matches (
    id, title, team_a, team_b, status,
    current_innings, current_score, wickets, legal_balls,
    target, first_innings_score, max_overs,
    series_name, venue, match_date, result_text, created_at
) VALUES (
    'completed-ind-aus-0',
    'IND vs AUS — 1st T20I',
    'IND', 'AUS', 'COMPLETED',
    2, 184, 5, 117, 181, 180, 20,
    'Neon Trophy T20 Series 2026', 'Narendra Modi Stadium, Ahmedabad',
    CURRENT_TIMESTAMP - INTERVAL '1' DAY, 'IND won by 5 wickets (3 balls left)', CURRENT_TIMESTAMP
) ON CONFLICT (id) DO NOTHING;
