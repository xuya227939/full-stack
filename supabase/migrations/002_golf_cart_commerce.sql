BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE public.commerce_roles (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, role text NOT NULL CHECK(role IN ('admin','customer')) DEFAULT 'customer');
CREATE TABLE public.products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE, sku text NOT NULL UNIQUE, model_code text NOT NULL, name text NOT NULL,
 category text NOT NULL CHECK(category IN ('2-passenger','4-passenger','6-passenger','8-passenger','lifted','utility','street-legal')), is_street_legal boolean NOT NULL DEFAULT false,
 price_cents integer NOT NULL CHECK(price_cents >= 100), compare_at_price_cents integer CHECK(compare_at_price_cents > 0),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')), is_featured boolean NOT NULL DEFAULT false, is_bestseller boolean NOT NULL DEFAULT false, sort_order integer NOT NULL DEFAULT 0,
 media jsonb NOT NULL, highlights jsonb NOT NULL DEFAULT '[]', specs jsonb NOT NULL DEFAULT '{}', accessories jsonb NOT NULL DEFAULT '[]', use_cases jsonb NOT NULL DEFAULT '[]', faqs jsonb NOT NULL DEFAULT '[]', warranty_summary text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '', related_product_ids uuid[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.quotes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quote_no text NOT NULL UNIQUE DEFAULT ('QT-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))), user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 first_name text NOT NULL, last_name text NOT NULL, email text NOT NULL, phone_whatsapp text NOT NULL, country text NOT NULL, company_name text, product_id uuid REFERENCES public.products(id) ON DELETE SET NULL, product_model text NOT NULL, quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100), shipping_destination text NOT NULL, additional_requirements text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','quoted','converted_to_order','closed')), internal_notes text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_no text NOT NULL UNIQUE DEFAULT ('VD-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))), user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 purchase_mode text NOT NULL DEFAULT 'cart' CHECK(purchase_mode IN ('cart','buy_now')), source text NOT NULL CHECK(source IN ('storefront','admin_payment_link')), quote_id uuid REFERENCES public.quotes(id) ON DELETE SET NULL,
 customer_email text NOT NULL, customer_name text NOT NULL, customer_phone text NOT NULL, shipping_address jsonb NOT NULL,
 currency text NOT NULL DEFAULT 'USD' CHECK(currency='USD'), subtotal_cents bigint NOT NULL CHECK(subtotal_cents > 0), total_cents bigint NOT NULL CHECK(total_cents > 0),
 payment_provider text NOT NULL DEFAULT 'stripe' CHECK(payment_provider IN ('stripe','paypal')), payment_status text NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','paid','refunded','failed')),
 payment_session_id text UNIQUE, payment_link_url text, payment_intent_id text, paid_at timestamptz,
 erp_order_id text, erp_sync_status text NOT NULL DEFAULT 'pending' CHECK(erp_sync_status IN ('pending','synced','failed')), erp_status text, erp_updated_at timestamptz,
 fulfillment_status text NOT NULL DEFAULT 'unfulfilled' CHECK(fulfillment_status IN ('unfulfilled','processing','shipped','delivered')), tracking_carrier text, tracking_number text, shipped_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.order_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE, product_id uuid REFERENCES public.products(id) ON DELETE SET NULL, sku text NOT NULL, model_code text NOT NULL, product_name text NOT NULL, unit_price_cents integer NOT NULL CHECK(unit_price_cents >= 100), quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100), image_url text NOT NULL);
CREATE TABLE public.customer_addresses (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, recipient_name text NOT NULL, phone text NOT NULL, country text NOT NULL, state text NOT NULL, city text NOT NULL, address_line1 text NOT NULL, address_line2 text NOT NULL DEFAULT '', postal_code text NOT NULL, is_default boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX addresses_one_default ON public.customer_addresses(user_id) WHERE is_default;
CREATE TABLE public.commerce_events (id text PRIMARY KEY, provider text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.commerce_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), dedupe_key text NOT NULL UNIQUE, kind text NOT NULL CHECK(kind IN ('erp','email')), payload jsonb NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','processing','success','failed','dead')), attempts integer NOT NULL DEFAULT 0, next_retry_at timestamptz NOT NULL DEFAULT now(), last_error text, alerted_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.erp_sync_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL, direction text NOT NULL CHECK(direction IN ('outbound','inbound')), event_type text NOT NULL, request_payload jsonb NOT NULL DEFAULT '{}', response_payload jsonb, http_status integer, status text NOT NULL CHECK(status IN ('success','failed')), retry_count integer NOT NULL DEFAULT 0, next_retry_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.commerce_rate_limits (key text PRIMARY KEY, count integer NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX rate_limits_expiry ON public.commerce_rate_limits(expires_at);
CREATE INDEX products_catalog ON public.products(status,category,sort_order);
CREATE INDEX orders_user ON public.orders(user_id,created_at DESC);
CREATE INDEX quotes_user ON public.quotes(user_id,created_at DESC);
CREATE INDEX jobs_due ON public.commerce_jobs(status,next_retry_at);
CREATE INDEX logs_order ON public.erp_sync_logs(order_id,created_at DESC);
CREATE INDEX order_items_order ON public.order_items(order_id);
CREATE FUNCTION public.commerce_touch() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER products_touch BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.commerce_touch();
CREATE TRIGGER orders_touch BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.commerce_touch();
CREATE TRIGGER quotes_touch BEFORE UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.commerce_touch();

-- NextAuth sessions are not Supabase access tokens: application queries are scoped separately.
ALTER TABLE public.commerce_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.commerce_roles,public.products,public.quotes,public.orders,public.order_items,public.customer_addresses,public.commerce_events,public.commerce_jobs,public.erp_sync_logs,public.commerce_rate_limits FROM anon,authenticated;
GRANT ALL ON public.commerce_roles,public.products,public.quotes,public.orders,public.order_items,public.customer_addresses,public.commerce_events,public.commerce_jobs,public.erp_sync_logs,public.commerce_rate_limits TO service_role;
GRANT SELECT ON public.products TO anon,authenticated;
CREATE POLICY published_products ON public.products FOR SELECT TO anon,authenticated USING(status='published');
GRANT SELECT ON public.orders,public.order_items,public.customer_addresses TO authenticated;
GRANT SELECT(id,quote_no,user_id,first_name,last_name,email,phone_whatsapp,country,company_name,product_id,product_model,quantity,shipping_destination,additional_requirements,status,created_at,updated_at) ON public.quotes TO authenticated;
CREATE POLICY own_orders ON public.orders FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY own_items ON public.order_items FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.orders o WHERE o.id=order_id AND o.user_id=auth.uid()));
CREATE POLICY own_quotes ON public.quotes FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY own_addresses ON public.customer_addresses FOR SELECT TO authenticated USING(user_id=auth.uid());

CREATE FUNCTION public.commerce_create_order(p_order jsonb,p_items jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE o public.orders; calculated bigint;
BEGIN
 SELECT sum((i->>'unit_price_cents')::bigint * (i->>'quantity')::integer) INTO calculated FROM jsonb_array_elements(p_items) i;
 IF calculated IS NULL OR calculated <> (p_order->>'total_cents')::bigint OR calculated <> (p_order->>'subtotal_cents')::bigint THEN RAISE EXCEPTION 'Invalid total'; END IF;
 INSERT INTO orders(user_id,purchase_mode,source,quote_id,customer_email,customer_name,customer_phone,shipping_address,subtotal_cents,total_cents)
 VALUES((p_order->>'user_id')::uuid,coalesce(p_order->>'purchase_mode','cart'),p_order->>'source',(p_order->>'quote_id')::uuid,p_order->>'customer_email',p_order->>'customer_name',p_order->>'customer_phone',p_order->'shipping_address',calculated,calculated) RETURNING * INTO o;
 INSERT INTO order_items(order_id,product_id,sku,model_code,product_name,unit_price_cents,quantity,image_url)
 SELECT o.id,(i->>'product_id')::uuid,i->>'sku',i->>'model_code',i->>'product_name',(i->>'unit_price_cents')::integer,(i->>'quantity')::integer,i->>'image_url' FROM jsonb_array_elements(p_items) i;
 RETURN to_jsonb(o);
END $$;
CREATE FUNCTION public.commerce_complete_payment(p_event_id text,p_order_id uuid,p_session_id text,p_amount bigint,p_currency text,p_intent text) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE o public.orders;
BEGIN
 SELECT * INTO o FROM orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND OR o.payment_session_id IS DISTINCT FROM p_session_id OR o.total_cents <> p_amount OR lower(o.currency) <> lower(p_currency) THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM commerce_events WHERE id='stripe:'||p_event_id) THEN RETURN false; END IF;
 INSERT INTO commerce_events(id,provider) VALUES('stripe:'||p_event_id,'stripe');
 IF o.payment_status IN ('paid','refunded') THEN RETURN false; END IF;
 IF o.payment_status NOT IN ('unpaid','failed') THEN RAISE EXCEPTION 'Invalid payment transition'; END IF;
 UPDATE orders SET payment_status='paid',paid_at=now(),payment_intent_id=p_intent WHERE id=o.id;
 INSERT INTO commerce_jobs(dedupe_key,kind,payload) VALUES('erp:'||o.id,'erp',jsonb_build_object('order_id',o.id)),('paid:'||o.id,'email',jsonb_build_object('template','paid','order_id',o.id)) ON CONFLICT DO NOTHING;
 IF o.quote_id IS NOT NULL THEN UPDATE quotes SET status='converted_to_order' WHERE id=o.quote_id; END IF;
 RETURN true;
END $$;
CREATE FUNCTION public.commerce_erp_event(p_event jsonb) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE o public.orders; rank_old integer; rank_new integer;
BEGIN
 SELECT * INTO o FROM orders WHERE order_no=p_event->>'order_no' FOR UPDATE;
 IF NOT FOUND OR o.payment_status<>'paid' THEN RAISE EXCEPTION 'Unknown or unpaid order'; END IF;
 IF o.erp_order_id IS NOT NULL AND o.erp_order_id <> p_event->>'erp_order_id' THEN RAISE EXCEPTION 'ERP identity mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM commerce_events WHERE id='erp:'||(p_event->>'event_id')) THEN RETURN false; END IF;
 INSERT INTO commerce_events(id,provider) VALUES('erp:'||(p_event->>'event_id'),'erp');
 IF o.erp_updated_at IS NOT NULL AND (p_event->>'occurred_at')::timestamptz <= o.erp_updated_at THEN RETURN false; END IF;
 rank_old=array_position(ARRAY['unfulfilled','processing','shipped','delivered'],o.fulfillment_status); rank_new=array_position(ARRAY['unfulfilled','processing','shipped','delivered'],p_event->>'fulfillment_status');
 IF rank_new < rank_old THEN RETURN false; END IF;
 UPDATE orders SET erp_order_id=p_event->>'erp_order_id',erp_status=p_event->>'erp_status',erp_sync_status='synced',erp_updated_at=(p_event->>'occurred_at')::timestamptz,fulfillment_status=p_event->>'fulfillment_status',tracking_carrier=coalesce(p_event->>'tracking_carrier',tracking_carrier),tracking_number=coalesce(p_event->>'tracking_number',tracking_number),shipped_at=CASE WHEN rank_new>=3 THEN coalesce(shipped_at,now()) ELSE shipped_at END WHERE id=o.id;
 INSERT INTO erp_sync_logs(order_id,direction,event_type,request_payload,status) VALUES(o.id,'inbound',p_event->>'event_id',p_event,'success');
 IF rank_new>=3 AND rank_old<3 THEN INSERT INTO commerce_jobs(dedupe_key,kind,payload) VALUES('shipped:'||o.id,'email',jsonb_build_object('template','shipped','order_id',o.id)) ON CONFLICT DO NOTHING; END IF;
 RETURN true;
END $$;
CREATE FUNCTION public.commerce_claim_jobs() RETURNS SETOF public.commerce_jobs LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 UPDATE commerce_jobs SET status='dead',last_error=coalesce(last_error,'Worker lease expired after final attempt') WHERE status='processing' AND next_retry_at<=now() AND attempts>=8;
 RETURN QUERY UPDATE commerce_jobs SET status='processing',attempts=attempts+1,next_retry_at=now()+interval '5 minutes' WHERE id IN (SELECT id FROM commerce_jobs WHERE status IN ('pending','failed','processing') AND next_retry_at<=now() AND attempts<8 ORDER BY created_at LIMIT 10 FOR UPDATE SKIP LOCKED) RETURNING *;
END $$;
CREATE FUNCTION public.commerce_limit(p_key text,p_limit integer) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE n integer;
BEGIN
 INSERT INTO commerce_rate_limits(key,count,expires_at) VALUES(p_key,1,now()+interval '1 hour') ON CONFLICT(key) DO UPDATE SET count=CASE WHEN commerce_rate_limits.expires_at<now() THEN 1 ELSE commerce_rate_limits.count+1 END,expires_at=CASE WHEN commerce_rate_limits.expires_at<now() THEN now()+interval '1 hour' ELSE commerce_rate_limits.expires_at END RETURNING count INTO n;
 DELETE FROM commerce_rate_limits WHERE expires_at < now()-interval '1 day'; RETURN n<=p_limit;
END $$;
CREATE FUNCTION public.commerce_save_address(p_user uuid,p_address jsonb) RETURNS uuid LANGUAGE plpgsql SET search_path=public AS $$
DECLARE result uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text,0));
 IF (SELECT count(*) FROM customer_addresses WHERE user_id=p_user)>=20 THEN RAISE EXCEPTION 'Address limit reached'; END IF;
 IF (p_address->>'is_default')::boolean THEN UPDATE customer_addresses SET is_default=false WHERE user_id=p_user; END IF;
 INSERT INTO customer_addresses(user_id,recipient_name,phone,country,state,city,address_line1,address_line2,postal_code,is_default) VALUES(p_user,p_address->>'recipient_name',p_address->>'phone',p_address->>'country',p_address->>'state',p_address->>'city',p_address->>'address_line1',p_address->>'address_line2',p_address->>'postal_code',(p_address->>'is_default')::boolean) RETURNING id INTO result; RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.commerce_create_order(jsonb,jsonb),public.commerce_complete_payment(text,uuid,text,bigint,text,text),public.commerce_erp_event(jsonb),public.commerce_claim_jobs(),public.commerce_limit(text,integer),public.commerce_save_address(uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_create_order(jsonb,jsonb),public.commerce_complete_payment(text,uuid,text,bigint,text,text),public.commerce_erp_event(jsonb),public.commerce_claim_jobs(),public.commerce_limit(text,integer),public.commerce_save_address(uuid,jsonb) TO service_role;
CREATE FUNCTION public.commerce_quote_jobs() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO commerce_jobs(dedupe_key,kind,payload) VALUES('quote-sales:'||NEW.id,'email',jsonb_build_object('template','quote-sales','quote_id',NEW.id)),('quote-customer:'||NEW.id,'email',jsonb_build_object('template','quote-customer','quote_id',NEW.id)); RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.commerce_quote_jobs() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER quote_jobs AFTER INSERT ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.commerce_quote_jobs();

-- Full refunds and failed/expired Checkout sessions are server-notification transitions.
CREATE FUNCTION public.commerce_refund(p_event_id text,p_intent text,p_amount bigint,p_currency text) RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
DECLARE o public.orders;
BEGIN
 SELECT * INTO o FROM orders WHERE payment_intent_id=p_intent FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF lower(o.currency)<>lower(p_currency) OR p_amount>o.total_cents THEN RAISE EXCEPTION 'Refund mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM commerce_events WHERE id='stripe:'||p_event_id) THEN RETURN false; END IF;
 INSERT INTO commerce_events(id,provider) VALUES('stripe:'||p_event_id,'stripe');
 IF o.payment_status<>'paid' OR p_amount<o.total_cents THEN RETURN false; END IF;
 UPDATE orders SET payment_status='refunded',erp_sync_status='pending' WHERE id=o.id;
 INSERT INTO commerce_jobs(dedupe_key,kind,payload) VALUES('erp-refund:'||o.id,'erp',jsonb_build_object('order_id',o.id,'event_type','order.refunded')) ON CONFLICT DO NOTHING;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.commerce_refund(text,text,bigint,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commerce_refund(text,text,bigint,text) TO service_role;

COMMIT;
