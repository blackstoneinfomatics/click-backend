
-- Serialize service area writes to prevent concurrent overlapping inserts.
CREATE OR REPLACE FUNCTION public.prevent_service_area_overlap()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    conflicting_area_name VARCHAR(100);
BEGIN
    -- Acquire a transaction-level lock.
    PERFORM pg_advisory_xact_lock(2147, 1101);

    SELECT existing.name
    INTO conflicting_area_name
    FROM public.service_areas AS existing
    WHERE existing.id IS DISTINCT FROM NEW.id
      AND existing.boundary && NEW.boundary
      AND ST_Intersects(existing.boundary, NEW.boundary)
      AND ST_Area(
          ST_CollectionExtract(
              ST_Intersection(existing.boundary, NEW.boundary),
              3
          )::geography
      ) > 0.01
    LIMIT 1;

    IF FOUND THEN
        RAISE EXCEPTION
            'Service area overlaps with existing area: %',
            conflicting_area_name
            USING ERRCODE = '23P01';
    END IF;

    RETURN NEW;
END;
$$;

-- Validate before inserting or changing a boundary.
CREATE TRIGGER service_areas_prevent_overlap_trigger
BEFORE INSERT OR UPDATE OF boundary
ON public.service_areas
FOR EACH ROW
EXECUTE FUNCTION public.prevent_service_area_overlap();
