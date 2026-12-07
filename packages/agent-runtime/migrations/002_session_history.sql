-- started indicates that a first prompt might have been submitted, not that history exists.
ALTER TABLE agent_session ADD COLUMN history_confirmed boolean NOT NULL DEFAULT false;
ALTER TABLE agent_session ADD CONSTRAINT agent_session_confirmed_requires_attempt
  CHECK (NOT history_confirmed OR started);
