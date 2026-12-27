CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE TABLE public.inventory_products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 160),
 description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 5000),
 category text NOT NULL CHECK (category IN ('hombre','mujer','ninos','accesorios')),
 sub text NOT NULL,
 brand text NOT NULL DEFAULT '',
 price numeric(12,2) NOT NULL CHECK (price >= 0),
 sizes text[] NOT NULL DEFAULT '{}',
 stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
 images text[] NOT NULL DEFAULT '{}' CHECK (cardinality(images) <= 12),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX inventory_products_created_id_idx ON public.inventory_products(created_at DESC, id);
CREATE INDEX inventory_products_category_idx ON public.inventory_products(category);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_products TO authenticated;
GRANT ALL ON public.inventory_products TO service_role;
ALTER TABLE public.inventory_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin inventory select" ON public.inventory_products FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin inventory insert" ON public.inventory_products FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin inventory update" ON public.inventory_products FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin inventory delete" ON public.inventory_products FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE FUNCTION public.inventory_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER inventory_updated_at BEFORE UPDATE ON public.inventory_products FOR EACH ROW EXECUTE FUNCTION public.inventory_updated_at();
CREATE POLICY "Admin product images select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin product images insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin product images update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin product images delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));