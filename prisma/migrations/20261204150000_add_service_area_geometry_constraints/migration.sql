-- Validate service area geometry
ALTER TABLE public.service_areas
ADD CONSTRAINT service_areas_boundary_valid_chk
CHECK (
    ST_IsValid(boundary)
    AND NOT ST_IsEmpty(boundary)
);
