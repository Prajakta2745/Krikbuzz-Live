-- V4: Prediction results metadata & idempotent point transaction ledger
-- Does NOT delete any existing records.

ALTER TABLE predictions ADD COLUMN IF NOT EXISTS actual_runs INT;
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS result_status VARCHAR(20);
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS result_message VARCHAR(200);
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS scored_at TIMESTAMP;

-- Backfill existing scored predictions safely without altering points
UPDATE predictions
SET result_status = CASE
    WHEN points = 10 THEN 'CORRECT'
    WHEN points = 3 THEN 'ADJACENT'
    WHEN points = 0 THEN 'MISSED'
    ELSE 'PENDING'
END
WHERE result_status IS NULL;

UPDATE predictions
SET result_message = CASE
    WHEN points = 10 THEN '🎉 Excellent prediction! You earned 10 points.'
    WHEN points = 3 THEN '👏 Close prediction! You earned 3 points.'
    WHEN points = 0 THEN 'Oops! Missed this one. Better luck on the next over!'
    ELSE NULL
END
WHERE result_message IS NULL AND points IS NOT NULL;

CREATE TABLE IF NOT EXISTS prediction_point_transactions (
    id            VARCHAR(64) PRIMARY KEY,
    prediction_id VARCHAR(64) NOT NULL,
    user_id       VARCHAR(64) NOT NULL,
    match_id      VARCHAR(64) NOT NULL,
    innings       INT         NOT NULL,
    over_number   INT         NOT NULL,
    points_awarded INT        NOT NULL,
    outcome       VARCHAR(20) NOT NULL,
    created_at    TIMESTAMP   NOT NULL,
    CONSTRAINT fk_ppt_prediction FOREIGN KEY (prediction_id) REFERENCES predictions (id) ON DELETE CASCADE,
    CONSTRAINT fk_ppt_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_ppt_match FOREIGN KEY (match_id) REFERENCES matches (id) ON DELETE CASCADE,
    CONSTRAINT uk_ppt_prediction UNIQUE (prediction_id)
);

CREATE INDEX IF NOT EXISTS idx_ppt_user ON prediction_point_transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_ppt_match ON prediction_point_transactions (match_id);
