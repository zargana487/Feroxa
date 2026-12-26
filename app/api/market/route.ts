import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // 1. 1 DEFALIK ATM İSMİ BELİRLEME
    if (action === "set_tag") {
      const { userId, tag } = body;
      const cleanTag = String(tag || "").toLowerCase().trim();
      if (!cleanTag) return NextResponse.json({ error: "Geçerli bir isim gir." }, { status: 400 });

      const { data: existing } = await supabase
        .from("user_wallets")
        .select("transfer_tag")
        .eq("user_id", userId)
        .maybeSingle();

      if (existing?.transfer_tag) {
        return NextResponse.json({ error: "Kullanıcı adın zaten alınmış, değiştirilemez!" }, { status: 400 });
      }

      const { error } = await supabase.from("user_wallets").upsert({
        user_id: userId,
        transfer_tag: cleanTag,
      });

      if (error) return NextResponse.json({ error: "Bu isim başka biri tarafından alınmış." }, { status: 400 });
      return NextResponse.json({ success: true });
    }

    // 2. ATM BAKİYE GÖNDERME
    if (action === "atm_transfer") {
      const { senderId, receiverTag, amount } = body;
      const numAmount = Number(amount);
      if (numAmount <= 0) return NextResponse.json({ error: "Tutar 0'dan büyük olmalı." }, { status: 400 });

      const { data: receiver } = await supabase
        .from("user_wallets")
        .select("user_id, available_balance")
        .eq("transfer_tag", String(receiverTag).toLowerCase().trim())
        .maybeSingle();

      if (!receiver) return NextResponse.json({ error: "Bu isme sahip kullanıcı bulunamadı." }, { status: 404 });
      if (receiver.user_id === senderId) return NextResponse.json({ error: "Kendine bakiye gönderemezsin." }, { status: 400 });

      const { data: sender } = await supabase
        .from("user_wallets")
        .select("available_balance")
        .eq("user_id", senderId)
        .maybeSingle();

      if (!sender || Number(sender.available_balance) < numAmount) {
        return NextResponse.json({ error: "Yetersiz bakiye." }, { status: 400 });
      }

      await supabase
        .from("user_wallets")
        .update({ available_balance: Number(sender.available_balance) - numAmount })
        .eq("user_id", senderId);

      await supabase
        .from("user_wallets")
        .update({ available_balance: Number(receiver.available_balance) + numAmount })
        .eq("user_id", receiver.user_id);

      return NextResponse.json({ success: true });
    }

    // 3. İLAN SATIN ALMA (PARAYI HAVUZA ALIR)
    if (action === "buy_listing") {
      const { listingId, buyerId } = body;

      const { data: listing } = await supabase
        .from("listings")
        .select("*")
        .eq("id", listingId)
        .eq("status", "active")
        .maybeSingle();

      if (!listing) return NextResponse.json({ error: "İlan bulunamadı veya satılmış." }, { status: 404 });
      if (listing.seller_id === buyerId) return NextResponse.json({ error: "Kendi ilanını alamazsın." }, { status: 400 });

      const { data: buyer } = await supabase
        .from("user_wallets")
        .select("available_balance")
        .eq("user_id", buyerId)
        .maybeSingle();

      const price = Number(listing.price);
      if (!buyer || Number(buyer.available_balance) < price) {
        return NextResponse.json({ error: "Yetersiz bakiye." }, { status: 400 });
      }

      const comm = Math.round(price * 0.05 * 100) / 100;
      const net = Math.round((price - comm) * 100) / 100;

      // Alıcıdan parayı düş
      await supabase
        .from("user_wallets")
        .update({ available_balance: Number(buyer.available_balance) - price })
        .eq("user_id", buyerId);

      // Satıcının bekleme havuzuna ekle
      const { data: seller } = await supabase
        .from("user_wallets")
        .select("pending_balance")
        .eq("user_id", listing.seller_id)
        .maybeSingle();

      await supabase.from("user_wallets").upsert({
        user_id: listing.seller_id,
        pending_balance: Number(seller?.pending_balance || 0) + net,
      });

      await supabase.from("listings").update({ status: "sold" }).eq("id", listingId);

      await supabase.from("orders").insert({
        listing_id: listingId,
        buyer_id: buyerId,
        seller_id: listing.seller_id,
        amount: price,
        commission_amount: comm,
        seller_net_amount: net,
        status: "pending_approval",
      });

      return NextResponse.json({ success: true });
    }

    // 4. SİPARİŞ ONAYLAMA (%95 SATICIYA, %5 SENİN SİTE BAKİYENE)
    if (action === "complete_order") {
      const { orderId } = body;
      const { data: order } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .in("status", ["pending_approval", "disputed"])
        .maybeSingle();

      if (!order) return NextResponse.json({ error: "Sipariş bulunamadı." }, { status: 404 });

      const { data: seller } = await supabase
        .from("user_wallets")
        .select("available_balance, pending_balance")
        .eq("user_id", order.seller_id)
        .maybeSingle();

      if (seller) {
        await supabase
          .from("user_wallets")
          .update({
            pending_balance: Math.max(0, Number(seller.pending_balance) - Number(order.seller_net_amount)),
            available_balance: Number(seller.available_balance) + Number(order.seller_net_amount),
          })
          .eq("user_id", order.seller_id);
      }

      // %5 Komisyonu senin (is_platform_owner = true) bakiyene ekle
      const { data: owner } = await supabase
        .from("user_wallets")
        .select("user_id, available_balance")
        .eq("is_platform_owner", true)
        .maybeSingle();

      if (owner) {
        await supabase
          .from("user_wallets")
          .update({ available_balance: Number(owner.available_balance) + Number(order.commission_amount) })
          .eq("user_id", owner.user_id);
      }

      await supabase.from("orders").update({ status: "completed" }).eq("id", orderId);
      return NextResponse.json({ success: true });
    }

    // 5. ŞİKAYET HAKLIYSA ALICIYA İADE
    if (action === "refund_order") {
      const { orderId } = body;
      const { data: order } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .in("status", ["pending_approval", "disputed"])
        .maybeSingle();

      if (!order) return NextResponse.json({ error: "Sipariş bulunamadı." }, { status: 404 });

      const { data: seller } = await supabase
        .from("user_wallets")
        .select("pending_balance")
        .eq("user_id", order.seller_id)
        .maybeSingle();

      if (seller) {
        await supabase
          .from("user_wallets")
          .update({ pending_balance: Math.max(0, Number(seller.pending_balance) - Number(order.seller_net_amount)) })
          .eq("user_id", order.seller_id);
      }

      const { data: buyer } = await supabase
        .from("user_wallets")
        .select("available_balance")
        .eq("user_id", order.buyer_id)
        .maybeSingle();

      if (buyer) {
        await supabase
          .from("user_wallets")
          .update({ available_balance: Number(buyer.available_balance) + Number(order.amount) })
          .eq("user_id", order.buyer_id);
      }

      await supabase.from("orders").update({ status: "refunded" }).eq("id", orderId);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
  }
}
