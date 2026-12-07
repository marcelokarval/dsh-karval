CREATE TABLE durable_job (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL,
  actor_id text NOT NULL,
  operation_key text NOT NULL CHECK (length(operation_key) BETWEEN 1 AND 200),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'running', 'recoverable', 'confirmed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  receipt text,
  FOREIGN KEY (space_id) REFERENCES product_space (id) ON DELETE CASCADE,
  UNIQUE (space_id, actor_id, operation_key),
  CHECK ((state = 'confirmed') = (receipt IS NOT NULL))
);
