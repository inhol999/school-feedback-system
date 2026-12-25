CREATE TABLE IF NOT EXISTS public.category_department_mappings (
    category_id BIGINT PRIMARY KEY REFERENCES public.categories(id) ON DELETE CASCADE,
    department_id BIGINT NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
    UNIQUE (category_id, department_id)
);

INSERT INTO public.category_department_mappings (category_id, department_id)
SELECT c.id, d.id
FROM (VALUES
    ('Academic', 'Academic Department'),
    ('Facilities', 'Facilities Department'),
    ('Internet and Technology', 'IT Department'),
    ('Teaching', 'Academic Department'),
    ('Student Services', 'Student Services'),
    ('Other', 'Administration')
) AS routing(category_name, department_name)
JOIN public.categories c ON c.category_name = routing.category_name
JOIN public.departments d ON d.department_name = routing.department_name
ON CONFLICT (category_id) DO UPDATE
SET department_id = EXCLUDED.department_id;

DO $$
DECLARE
    unmapped_categories TEXT;
BEGIN
    SELECT string_agg(c.category_name, ', ' ORDER BY c.category_name)
    INTO unmapped_categories
    FROM public.categories c
    LEFT JOIN public.category_department_mappings mapping ON mapping.category_id = c.id
    WHERE mapping.category_id IS NULL;

    IF unmapped_categories IS NOT NULL THEN
        RAISE EXCEPTION 'No department routing is configured for categories: %', unmapped_categories;
    END IF;
END;
$$;

UPDATE public.feedback f
SET assigned_department_id = mapping.department_id
FROM public.category_department_mappings mapping
WHERE mapping.category_id = f.category_id;

ALTER TABLE public.feedback
    ALTER COLUMN assigned_department_id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'feedback_category_department_mapping_fk'
          AND conrelid = 'public.feedback'::regclass
    ) THEN
        ALTER TABLE public.feedback
            ADD CONSTRAINT feedback_category_department_mapping_fk
            FOREIGN KEY (category_id, assigned_department_id)
            REFERENCES public.category_department_mappings (category_id, department_id);
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_feedback_department_from_category()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT mapping.department_id
    INTO NEW.assigned_department_id
    FROM public.category_department_mappings mapping
    WHERE mapping.category_id = NEW.category_id;

    IF NEW.assigned_department_id IS NULL THEN
        RAISE EXCEPTION 'No department routing is configured for category %', NEW.category_id
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS feedback_category_department_route ON public.feedback;
CREATE TRIGGER feedback_category_department_route
BEFORE INSERT OR UPDATE OF category_id, assigned_department_id ON public.feedback
FOR EACH ROW
EXECUTE FUNCTION public.set_feedback_department_from_category();

ALTER TABLE public.category_department_mappings ENABLE ROW LEVEL SECURITY;
