-- Expose only approved, non-sensitive catalogue fields to the anon API key.
-- All other public tables remain inaccessible to anon/authenticated roles.
DROP VIEW IF EXISTS public.services_public;

CREATE VIEW public.services_public WITH (security_barrier = true) AS
SELECT
  s.id,
  COALESCE(p.name, s.provider_name) AS provider_name,
  s.name,
  s.category,
  s.description,
  s.long_description,
  s.price,
  s.price_unit,
  s.duration,
  s.rating,
  s.reviews,
  s.image,
  s.images,
  s.city,
  s.location,
  s.features,
  s.popular,
  s.instant,
  s.is_custom,
  s.admin_approval_status,
  p.avatar AS provider_avatar,
  p.verified AS provider_verified,
  p.experience AS provider_experience,
  p.rating AS provider_rating,
  (p.user_id IS NOT NULL) AS bookable,
  s.created_at
FROM public.services s
LEFT JOIN public.providers p ON p.id = s.provider_id
WHERE s.admin_approval_status = 'approved'
  AND s.is_deleted = false
  AND s.paused = false
  AND (p.id IS NULL OR p.status = 'approved');

REVOKE ALL PRIVILEGES ON TABLE public.services_public FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL PRIVILEGES ON TABLE public.services_public FROM anon';
    EXECUTE 'GRANT SELECT ON TABLE public.services_public TO anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL PRIVILEGES ON TABLE public.services_public FROM authenticated';
  END IF;
END $$;
