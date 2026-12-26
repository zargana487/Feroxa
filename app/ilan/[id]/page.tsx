-- 1. İlanı Bakiyeden Satın Alma (Parayı Bekleme Havuzuna Alır)
CREATE OR REPLACE FUNCTION buy_listing_escrow(p_listing_id UUID, p_buyer_id UUID)
RETURNS UUID AS $$
DECLARE
  v_listing RECORD;
  v_buyer_bal NUMERIC;
  v_comm NUMERIC;
  v_net NUMERIC;
  v_order_id UUID;
BEGIN
  SELECT * INTO v_listing FROM public.listings WHERE id = p_listing_id AND status = 'active' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'İlan bulunamadı veya satılmış.'; END IF;
  IF v_listing.seller_id = p_buyer_id THEN RAISE EXCEPTION 'Kendi ilanınızı alamazsınız.'; END IF;

  SELECT available_balance INTO v_buyer_bal FROM public.user_wallets WHERE user_id = p_buyer_id FOR UPDATE;
  IF v_buyer_bal IS NULL OR v_buyer_bal < v_listing.price THEN RAISE EXCEPTION 'Yetersiz bakiye.'; END IF;

  v_comm := ROUND(v_listing.price * 0.05, 2);
  v_net := v_listing.price - v_comm;

  UPDATE public.user_wallets SET available_balance = available_balance - v_listing.price WHERE user_id = p_buyer_id;

  INSERT INTO public.user_wallets (user_id, pending_balance) VALUES (v_listing.seller_id, v_net)
  ON CONFLICT (user_id) DO UPDATE SET pending_balance = user_wallets.pending_balance + v_net;

  UPDATE public.listings SET status = 'sold' WHERE id = p_listing_id;

  INSERT INTO public.orders (listing_id, buyer_id, seller_id, amount, commission_amount, seller_net_amount, status)
  VALUES (p_listing_id, p_buyer_id, v_listing.seller_id, v_listing.price, v_comm, v_net, 'pending_approval')
  RETURNING id INTO v_order_id;

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Admin Şikayeti Haklı Bulursa Alıcıya İade Fonksiyonu
CREATE OR REPLACE FUNCTION refund_order_escrow(p_order_id UUID)
RETURNS VOID AS $$
DECLARE
  v_order RECORD;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id AND status IN ('pending_approval', 'disputed') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sipariş bulunamadı.'; END IF;

  UPDATE public.user_wallets SET pending_balance = pending_balance - v_order.seller_net_amount WHERE user_id = v_order.seller_id;
  UPDATE public.user_wallets SET available_balance = available_balance + v_order.amount WHERE user_id = v_order.buyer_id;
  UPDATE public.orders SET status = 'refunded' WHERE id = p_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
