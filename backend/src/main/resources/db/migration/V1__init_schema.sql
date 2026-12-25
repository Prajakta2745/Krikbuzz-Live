-- Krikbuzz Live Initial Schema (PostgreSQL + Flyway)

CREATE TABLE users (
    id            VARCHAR(64)  PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(180) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMP    NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('FAN', 'ADMIN'))
);

CREATE TABLE matches (
    id              VARCHAR(64)  PRIMARY KEY,
    title           VARCHAR(200) NOT NULL,
    team_a          VARCHAR(40)  NOT NULL,
    team_b          VARCHAR(40)  NOT NULL,
    status          VARCHAR(30)  NOT NULL,
    current_innings INT          NOT NULL DEFAULT 1,
    current_score   INT          NOT NULL DEFAULT 0,
    wickets         INT          NOT NULL DEFAULT 0,
    legal_balls     INT          NOT NULL DEFAULT 0,
    target          INT,
    first_innings_score INT,
    max_overs       INT          NOT NULL DEFAULT 20,
    created_at      TIMESTAMP    NOT NULL,
    CONSTRAINT ck_matches_status CHECK (status IN ('LIVE', 'INNINGS_BREAK', 'COMPLETED', 'UPCOMING'))
);

CREATE TABLE balls (
    id             VARCHAR(64)  PRIMARY KEY,
    match_id       VARCHAR(64)  NOT NULL,
    seq            BIGINT       NOT NULL,
    innings        INT          NOT NULL,
    over_number    INT          NOT NULL,
    ball_number    INT          NOT NULL,
    batsman        VARCHAR(120) NOT NULL,
    bowler         VARCHAR(120) NOT NULL,
    runs           INT          NOT NULL DEFAULT 0,
    extras         INT          NOT NULL DEFAULT 0,
    extra_type     VARCHAR(20),
    is_legal       BOOLEAN      NOT NULL DEFAULT TRUE,
    is_wicket      BOOLEAN      NOT NULL DEFAULT FALSE,
    dismissal_type VARCHAR(60),
    commentary     TEXT         NOT NULL,
    created_at     TIMESTAMP    NOT NULL,
    CONSTRAINT fk_balls_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE,
    CONSTRAINT uk_balls_match_seq UNIQUE (match_id, seq)
);

CREATE INDEX idx_balls_match_seq ON balls (match_id, seq);
CREATE INDEX idx_balls_match_innings_over ON balls (match_id, innings, over_number);

CREATE TABLE predictions (
    id          VARCHAR(64) NOT NULL PRIMARY KEY,
    user_id     VARCHAR(64) NOT NULL,
    match_id    VARCHAR(64) NOT NULL,
    innings     INT         NOT NULL,
    over_number INT         NOT NULL,
    bucket      VARCHAR(10) NOT NULL,
    points      INT,
    created_at  TIMESTAMP   NOT NULL,
    CONSTRAINT fk_predictions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_predictions_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE,
    CONSTRAINT uk_predictions_user_match_innings_over UNIQUE (user_id, match_id, innings, over_number),
    CONSTRAINT ck_predictions_bucket CHECK (bucket IN ('0-5', '6-10', '11+'))
);

CREATE INDEX idx_predictions_match_user ON predictions (match_id, user_id);
CREATE INDEX idx_predictions_match_innings_over ON predictions (match_id, innings, over_number);

CREATE TABLE chat_messages (
    id         VARCHAR(64)  PRIMARY KEY,
    user_id    VARCHAR(64)  NOT NULL,
    match_id   VARCHAR(64)  NOT NULL,
    text       VARCHAR(500) NOT NULL,
    created_at TIMESTAMP    NOT NULL,
    CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE
);

CREATE INDEX idx_chat_match_created ON chat_messages (match_id, created_at);

-- Database-backed distributed lease to ensure only one simulator instance writes balls per match
CREATE TABLE simulator_locks (
    match_id     VARCHAR(64)  PRIMARY KEY,
    owner_id     VARCHAR(120) NOT NULL,
    locked_until TIMESTAMP    NOT NULL,
    updated_at   TIMESTAMP    NOT NULL,
    CONSTRAINT fk_sim_lock_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE
);
