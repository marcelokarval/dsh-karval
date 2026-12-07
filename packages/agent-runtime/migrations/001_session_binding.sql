CREATE TABLE agent_session (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES product_space (id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  started boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE domain_receipt (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES product_space (id) ON DELETE CASCADE,
  actor_id text NOT NULL,
  operation_key text NOT NULL,
  command jsonb NOT NULL,
  result jsonb NOT NULL,
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (space_id, actor_id, operation_key)
);
