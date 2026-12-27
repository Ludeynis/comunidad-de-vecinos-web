-- ============================================================================
-- MIGRACIÓN 002: Seguridad RLS, campos de pago, número de recibo correlativo
--                e inmutabilidad en public.cuotas
-- Ejecutar en Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Añadir columnas necesarias en public.cuotas (si no existen)
ALTER TABLE public.cuotas
  ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL DEFAULT 'cuota mensual',
  ADD COLUMN IF NOT EXISTS concepto TEXT,
  ADD COLUMN IF NOT EXISTS stripe_session_id TEXT,
  ADD COLUMN IF NOT EXISTS fecha_pago TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS metodo_pago TEXT,
  ADD COLUMN IF NOT EXISTS numero_recibo TEXT;

UPDATE public.cuotas
SET tipo = 'cuota mensual'
WHERE tipo IS NULL OR tipo NOT IN ('cuota mensual', 'derrama', 'morosidad', 'otros');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'cuotas_tipo_check'
  ) THEN
    ALTER TABLE public.cuotas
      ADD CONSTRAINT cuotas_tipo_check
      CHECK (tipo IN ('cuota mensual', 'derrama', 'morosidad', 'otros'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'cuotas_numero_recibo_key'
  ) THEN
    ALTER TABLE public.cuotas
      ADD CONSTRAINT cuotas_numero_recibo_key UNIQUE (numero_recibo);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_cuotas_propietario_id ON public.cuotas (propietario_id);
CREATE INDEX IF NOT EXISTS idx_cuotas_comunidad_id ON public.cuotas (comunidad_id);

-- 2. Secuencia y función para generar número de recibo correlativo REC-AAAA-NNNNNN
CREATE SEQUENCE IF NOT EXISTS public.cuotas_recibo_seq
  START WITH 1
  INCREMENT BY 1
  NO CYCLE;

CREATE OR REPLACE FUNCTION public.generate_numero_recibo()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_year TEXT := to_char(CURRENT_DATE, 'YYYY');
  v_seq BIGINT := nextval('public.cuotas_recibo_seq');
BEGIN
  RETURN 'REC-' || v_year || '-' || lpad(v_seq::TEXT, 6, '0');
END;
$$;

-- Backfill de recibo para cuotas que ya estuvieran pagadas antes de esta migración
UPDATE public.cuotas
SET numero_recibo = public.generate_numero_recibo(),
    fecha_pago = COALESCE(fecha_pago, NOW())
WHERE estado = 'pagada'
  AND numero_recibo IS NULL;

-- 3. Helper SECURITY DEFINER para obtener legacy_usuario_id del usuario autenticado
CREATE OR REPLACE FUNCTION public.get_my_legacy_usuario_id()
RETURNS BIGINT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT legacy_usuario_id FROM public.profiles WHERE id = auth.uid();
$$;

-- 4. Trigger de protección de pago (solo service_role puede marcar como pagada),
--    asignación automática de REC-AAAA-NNNNNN e inmutabilidad de cuotas pagadas
CREATE OR REPLACE FUNCTION public.enforce_cuotas_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), auth.role());
BEGIN
  -- 4.1 Inmutabilidad: una cuota pagada no se puede modificar
  IF TG_OP = 'UPDATE' AND OLD.estado = 'pagada' THEN
    IF NEW.estado IS DISTINCT FROM OLD.estado
       OR NEW.importe IS DISTINCT FROM OLD.importe
       OR NEW.numero_recibo IS DISTINCT FROM OLD.numero_recibo
       OR NEW.fecha_pago IS DISTINCT FROM OLD.fecha_pago
       OR NEW.fecha_emision IS DISTINCT FROM OLD.fecha_emision
       OR NEW.fecha_vencimiento IS DISTINCT FROM OLD.fecha_vencimiento
       OR NEW.concepto IS DISTINCT FROM OLD.concepto
       OR NEW.tipo IS DISTINCT FROM OLD.tipo THEN
      RAISE EXCEPTION 'Una cuota pagada es inmutable y no se puede modificar';
    END IF;
    RETURN NEW;
  END IF;

  -- 4.2 Solo el backend (service_role) o SQL Editor (v_role IS NULL) pueden pasar una cuota a 'pagada'
  IF NEW.estado = 'pagada' AND (TG_OP = 'INSERT' OR OLD.estado IS DISTINCT FROM 'pagada') THEN
    IF v_role IN ('anon', 'authenticated') THEN
      RAISE EXCEPTION 'No tienes permisos para marcar una cuota como pagada desde el cliente';
    END IF;

    IF NEW.numero_recibo IS NULL OR TRIM(NEW.numero_recibo) = '' THEN
      NEW.numero_recibo := public.generate_numero_recibo();
    END IF;

    IF NEW.fecha_pago IS NULL THEN
      NEW.fecha_pago := NOW();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cuotas_enforce_rules ON public.cuotas;
CREATE TRIGGER trg_cuotas_enforce_rules
  BEFORE INSERT OR UPDATE ON public.cuotas
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_cuotas_rules();

CREATE OR REPLACE FUNCTION public.prevent_delete_paid_cuota()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.estado = 'pagada' THEN
    RAISE EXCEPTION 'No se puede eliminar una cuota que ya ha sido pagada';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_cuotas_prevent_delete_paid ON public.cuotas;
CREATE TRIGGER trg_cuotas_prevent_delete_paid
  BEFORE DELETE ON public.cuotas
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_delete_paid_cuota();

-- 5. Row Level Security (RLS) en public.cuotas
ALTER TABLE public.cuotas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cuotas_select_owner_or_staff" ON public.cuotas;
DROP POLICY IF EXISTS "cuotas_insert_admin_unpaid" ON public.cuotas;
DROP POLICY IF EXISTS "cuotas_update_admin_unpaid" ON public.cuotas;
DROP POLICY IF EXISTS "cuotas_delete_admin_unpaid" ON public.cuotas;

-- SELECT:
--   - Propietario activo: solo SUS cuotas
--   - Presidente activo: cuotas de su comunidad
--   - Administrador activo: todas las cuotas
CREATE POLICY "cuotas_select_owner_or_staff"
  ON public.cuotas
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR (
      public.get_my_profile_role() = 'presidente'
      AND public.get_my_profile_estado() = 'activo'
      AND comunidad_id = public.get_my_profile_comunidad_id()
    )
    OR (
      public.get_my_profile_estado() = 'activo'
      AND propietario_id = public.get_my_legacy_usuario_id()
    )
  );

-- INSERT: solo admin activo, y nunca creando una cuota ya como 'pagada'
CREATE POLICY "cuotas_insert_admin_unpaid"
  ON public.cuotas
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin()
    AND estado <> 'pagada'
  );

-- UPDATE: solo admin activo, y solo sobre cuotas no pagadas sin poder pasarlas a 'pagada'
CREATE POLICY "cuotas_update_admin_unpaid"
  ON public.cuotas
  FOR UPDATE
  TO authenticated
  USING (
    public.is_admin()
    AND estado <> 'pagada'
  )
  WITH CHECK (
    public.is_admin()
    AND estado <> 'pagada'
  );

-- DELETE: solo admin activo, y solo sobre cuotas no pagadas
CREATE POLICY "cuotas_delete_admin_unpaid"
  ON public.cuotas
  FOR DELETE
  TO authenticated
  USING (
    public.is_admin()
    AND estado <> 'pagada'
  );
