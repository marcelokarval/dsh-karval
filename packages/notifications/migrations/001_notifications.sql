CREATE TABLE product_notification (
  space_id uuid NOT NULL REFERENCES product_space (id) ON DELETE CASCADE,
  id text NOT NULL,
  title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (space_id, id)
);
CREATE INDEX notifications_by_time ON product_notification (space_id, created_at DESC, id);
