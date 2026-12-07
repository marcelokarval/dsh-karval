CREATE TABLE review_proposal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES product_space (id) ON DELETE CASCADE,
  author_id text NOT NULL,
  object_id text NOT NULL,
  object_revision integer NOT NULL CHECK (object_revision >= 0),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  payload jsonb NOT NULL,
  approved_by text,
  approved_at timestamptz,
  receipt jsonb,
  CHECK ((approved_by IS NOT NULL AND approved_at IS NOT NULL AND receipt IS NOT NULL)
      OR (approved_by IS NULL AND approved_at IS NULL AND receipt IS NULL))
);
CREATE INDEX review_by_space ON review_proposal (space_id, id);
