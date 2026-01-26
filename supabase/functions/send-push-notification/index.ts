import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_id: string | null;
  device_id: string | null;
}

interface NotificationPayload {
  event_type?: string;
  title?: string;
  body?: string;
  url?: string;
  icon?: string;
  user_ids?: string[];
  device_id?: string;
  endpoint?: string;
  no_payload?: boolean;
  log_notification?: boolean;
}

// Helper to convert Uint8Array to ArrayBuffer (for type compatibility)
function toBuffer(arr: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(arr.length);
  new Uint8Array(buffer).set(arr);
  return buffer;
}

// Base64URL encoding/decoding utilities
function base64UrlEncode(data: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < data.length; i++) {
    binary += String.fromCharCode(data[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const decoded = atob(base64 + padding);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) {
    bytes[i] = decoded.charCodeAt(i);
  }
  return bytes;
}

// Convert ASN.1/DER ECDSA signature to JOSE (raw R||S)
function derToJoseSignature(der: Uint8Array, size = 32): Uint8Array {
  let offset = 0;
  if (der[offset++] !== 0x30) throw new Error("Invalid DER signature (expected SEQUENCE)");

  // Sequence length (short/long form)
  let seqLen = der[offset++];
  if (seqLen & 0x80) {
    const n = seqLen & 0x7f;
    seqLen = 0;
    for (let i = 0; i < n; i++) seqLen = (seqLen << 8) | der[offset++];
  }

  if (der[offset++] !== 0x02) throw new Error("Invalid DER signature (expected INTEGER for r)");
  const rLen = der[offset++];
  let r = der.slice(offset, offset + rLen);
  offset += rLen;

  if (der[offset++] !== 0x02) throw new Error("Invalid DER signature (expected INTEGER for s)");
  const sLen = der[offset++];
  let s = der.slice(offset, offset + sLen);

  // Drop leading 0x00 padding used to force positive INTEGER
  if (r.length > size && r[0] === 0x00) r = r.slice(1);
  if (s.length > size && s[0] === 0x00) s = s.slice(1);

  if (r.length > size || s.length > size) throw new Error("Invalid DER signature (r/s too long)");

  const out = new Uint8Array(size * 2);
  out.set(r, size - r.length);
  out.set(s, size * 2 - s.length);
  return out;
}

// Create VAPID JWT token (RFC 8292)
async function createVapidJwt(
  audience: string,
  subject: string,
  publicKey: Uint8Array,
  privateKey: Uint8Array
): Promise<string> {
  const encoder = new TextEncoder();

  const header = { typ: "JWT", alg: "ES256" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: audience,
    exp: now + 12 * 60 * 60,
    sub: subject,
  };

  const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify(header)));
  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  // Import private key as JWK
  // Public key is 65 bytes (0x04 + 32 bytes X + 32 bytes Y)
  const x = publicKey.slice(1, 33);
  const y = publicKey.slice(33, 65);

  const jwk: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    x: base64UrlEncode(x),
    y: base64UrlEncode(y),
    d: base64UrlEncode(privateKey),
  };

  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );

  // WebCrypto can return ECDSA signatures either as ASN.1/DER (common) or raw R||S (64 bytes).
  // JWS (JWT) ES256 requires raw R||S.
  const sigBytes = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      encoder.encode(signingInput)
    )
  );

  let joseSig: Uint8Array;
  if (sigBytes.length === 64) {
    // Already JOSE format
    joseSig = sigBytes;
  } else if (sigBytes.length > 0 && sigBytes[0] === 0x30) {
    // DER encoded SEQUENCE
    joseSig = derToJoseSignature(sigBytes, 32);
  } else {
    throw new Error("Unexpected ECDSA signature format");
  }

  return `${signingInput}.${base64UrlEncode(joseSig)}`;
}

// HKDF implementation for key derivation
async function hkdf(
  salt: Uint8Array,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number
): Promise<Uint8Array> {
  // Import IKM as HMAC key for PRK extraction
  const ikmKey = await crypto.subtle.importKey(
    "raw",
    toBuffer(ikm),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  // Extract: PRK = HMAC-SHA256(salt, ikm)
  let prk: Uint8Array;
  if (salt.length > 0) {
    const saltKey = await crypto.subtle.importKey(
      "raw",
      toBuffer(salt),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    prk = new Uint8Array(await crypto.subtle.sign("HMAC", saltKey, toBuffer(ikm)));
  } else {
    prk = new Uint8Array(await crypto.subtle.sign("HMAC", ikmKey, toBuffer(ikm)));
  }

  // Expand: OKM = HMAC-SHA256(PRK, info || 0x01)
  const prkKey = await crypto.subtle.importKey(
    "raw",
    toBuffer(prk),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const infoWithCounter = new Uint8Array(info.length + 1);
  infoWithCounter.set(info);
  infoWithCounter[info.length] = 1;

  const okm = new Uint8Array(await crypto.subtle.sign("HMAC", prkKey, toBuffer(infoWithCounter)));
  return okm.slice(0, length);
}

// Encrypt payload using ECDH + AES-GCM (RFC 8291 - aes128gcm)
async function encryptPayload(
  payload: string,
  clientPublicKeyB64: string,
  authSecretB64: string
): Promise<{ encrypted: Uint8Array; serverPublicKey: Uint8Array; salt: Uint8Array }> {
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(payload);
  
  // Decode subscription keys
  const clientPublicKey = base64UrlDecode(clientPublicKeyB64);
  const authSecret = base64UrlDecode(authSecretB64);
  
  // Generate server ECDH key pair
  const serverKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  
  // Export server public key in uncompressed format
  const serverPublicKeyRaw = await crypto.subtle.exportKey("raw", serverKeyPair.publicKey);
  const serverPublicKey = new Uint8Array(serverPublicKeyRaw);
  
  // Import client public key
  const clientKey = await crypto.subtle.importKey(
    "raw",
    toBuffer(clientPublicKey),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  
  // Derive shared secret using ECDH
  const sharedSecretBuffer = await crypto.subtle.deriveBits(
    { name: "ECDH", public: clientKey },
    serverKeyPair.privateKey,
    256
  );
  const sharedSecret = new Uint8Array(sharedSecretBuffer);
  
  // Generate random salt
  const salt = crypto.getRandomValues(new Uint8Array(16));
  
  // Derive IKM using HKDF with auth secret
  const authInfo = encoder.encode("WebPush: info\0");
  const fullAuthInfo = new Uint8Array(authInfo.length + clientPublicKey.length + serverPublicKey.length);
  fullAuthInfo.set(authInfo, 0);
  fullAuthInfo.set(clientPublicKey, authInfo.length);
  fullAuthInfo.set(serverPublicKey, authInfo.length + clientPublicKey.length);
  
  const ikm = await hkdf(authSecret, sharedSecret, fullAuthInfo, 32);
  
  // Derive content encryption key and nonce (RFC 8291 aes128gcm)
  // For aes128gcm, the info strings do NOT include the context (that was for aesgcm)
  // info = "Content-Encoding: aes128gcm" || 0x00
  // info = "Content-Encoding: nonce" || 0x00
  const cekInfo = encoder.encode("Content-Encoding: aes128gcm\0");
  const nonceInfo = encoder.encode("Content-Encoding: nonce\0");

  const cek = await hkdf(salt, ikm, cekInfo, 16);
  const nonce = await hkdf(salt, ikm, nonceInfo, 12);
  
  // Add padding (single byte 0x02 delimiter followed by padding)
  const paddedPayload = new Uint8Array(payloadBytes.length + 1);
  paddedPayload.set(payloadBytes);
  paddedPayload[payloadBytes.length] = 0x02; // Delimiter
  
  // Encrypt with AES-GCM
  const aesKey = await crypto.subtle.importKey(
    "raw",
    toBuffer(cek),
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );
  
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toBuffer(nonce) },
    aesKey,
    toBuffer(paddedPayload)
  );
  
  return {
    encrypted: new Uint8Array(encryptedBuffer),
    serverPublicKey,
    salt,
  };
}

// Build aes128gcm encrypted body with header
function buildAes128gcmBody(
  encrypted: Uint8Array,
  salt: Uint8Array,
  serverPublicKey: Uint8Array
): Uint8Array {
  // Header format: salt (16) + rs (4) + idlen (1) + keyid (65)
  const rs = 4096; // Record size
  const header = new Uint8Array(16 + 4 + 1 + 65);
  
  // Salt
  header.set(salt, 0);
  
  // Record size (4 bytes, big endian)
  const rsView = new DataView(header.buffer, 16, 4);
  rsView.setUint32(0, rs, false);
  
  // Key ID length
  header[20] = 65;
  
  // Key ID (server public key)
  header.set(serverPublicKey, 21);
  
  // Combine header + encrypted data
  const body = new Uint8Array(header.length + encrypted.length);
  body.set(header, 0);
  body.set(encrypted, header.length);
  
  return body;
}

// Send Web Push notification
async function sendWebPush(
  subscription: PushSubscription,
  payload: object | null,
  vapidPublicKey: string,
  vapidPrivateKey: string,
  vapidSubject: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Decode VAPID keys
    const vapidPublicKeyBytes = base64UrlDecode(vapidPublicKey);
    const vapidPrivateKeyBytes = base64UrlDecode(vapidPrivateKey);

    // Create VAPID JWT
    const audience = new URL(subscription.endpoint).origin;
    const jwt = await createVapidJwt(audience, vapidSubject, vapidPublicKeyBytes, vapidPrivateKeyBytes);

    // Base headers (valid for both payload and no-payload)
    const headersBase: Record<string, string> = {
      // RFC 8292
      "Authorization": `vapid t=${jwt}, k=${vapidPublicKey}`,
      "Crypto-Key": `p256ecdsa=${vapidPublicKey}`,
      "TTL": "86400",
      "Urgency": "normal",
    };

    // Apple Web Push (web.push.apple.com) is strict about Topic header format.
    // Keep it stable (32 chars, base64-friendly) to avoid sporadic rejections.
    if (subscription.endpoint.includes("web.push.apple.com")) {
      headersBase["Topic"] = "egoless".padEnd(32, "0");
    }

    // No-payload push: helps isolate encryption/decryption issues on iOS.
    if (!payload) {
      console.log(`Sending NO-PAYLOAD push to ${subscription.endpoint.substring(0, 60)}...`);

      const response = await fetch(subscription.endpoint, {
        method: "POST",
        headers: headersBase,
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Push (no-payload) failed: ${response.status} - ${errorText}`);

        // VAPID mismatch / wrong credentials => subscription is not usable with current VAPID keys
        if (
          response.status === 400 && errorText.includes('VapidPkHashMismatch') ||
          response.status === 403 && errorText.toLowerCase().includes('vapid')
        ) {
          return { success: false, error: 'vapid_mismatch' };
        }

        if (response.status === 404 || response.status === 410) {
          return { success: false, error: "subscription_expired" };
        }

        return { success: false, error: `HTTP ${response.status}: ${errorText}` };
      }

      console.log(`Push (no-payload) accepted: ${response.status}`);
      return { success: true };
    }

    const payloadString = JSON.stringify(payload);

    // Encrypt the payload
    const { encrypted, serverPublicKey, salt } = await encryptPayload(
      payloadString,
      subscription.p256dh,
      subscription.auth
    );

    // Build the request body
    const body = buildAes128gcmBody(encrypted, salt, serverPublicKey);

    console.log(`Sending push to ${subscription.endpoint.substring(0, 60)}...`);
    console.log(`Payload size: ${payloadString.length}, Encrypted size: ${body.length}`);

    // Payload headers
    const headers: Record<string, string> = {
      ...headersBase,
      "Content-Type": "application/octet-stream",
      "Content-Encoding": "aes128gcm",
      "Content-Length": String(body.length),
    };

    const response = await fetch(subscription.endpoint, {
      method: "POST",
      headers,
      body: toBuffer(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Push failed: ${response.status} - ${errorText}`);

      // VAPID mismatch / wrong credentials => subscription is not usable with current VAPID keys
      if (
        (response.status === 400 && errorText.includes('VapidPkHashMismatch')) ||
        (response.status === 403 && errorText.toLowerCase().includes('vapid'))
      ) {
        return { success: false, error: 'vapid_mismatch' };
      }

      if (response.status === 404 || response.status === 410) {
        return { success: false, error: "subscription_expired" };
      }

      return { success: false, error: `HTTP ${response.status}: ${errorText}` };
    }

    console.log(`Push accepted: ${response.status}`);
    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error sending push:", errorMessage);
    return { success: false, error: errorMessage };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Normalize VAPID values (public key must be base64url without padding; subject should be mailto: or https:)
    const vapidPublicKeyEnv = Deno.env.get("VAPID_PUBLIC_KEY")!;
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;
    const vapidSubjectEnv = Deno.env.get("VAPID_SUBJECT")!;

    if (!vapidPublicKeyEnv || !vapidPrivateKey || !vapidSubjectEnv) {
      throw new Error("VAPID keys not configured");
    }

    const vapidPublicKey = vapidPublicKeyEnv
      .trim()
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");

    const vapidSubject = vapidSubjectEnv.includes(":") ? vapidSubjectEnv.trim() : `mailto:${vapidSubjectEnv.trim()}`;

    console.log("VAPID subject:", vapidSubject);
    console.log("VAPID public key prefix:", vapidPublicKey.slice(0, 12), "len:", vapidPublicKey.length);


    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: NotificationPayload = await req.json();
    console.log("Received notification request:", JSON.stringify(body, null, 2));

    let {
      event_type,
      title,
      body: notificationBody,
      url,
      icon,
      user_ids,
      device_id,
      endpoint,
      no_payload = false,
      log_notification = true,
    } = body;

    const isNoPayload = Boolean(no_payload);

    // Ensure non-null values for logging/DB even when we do a no-payload push
    if (isNoPayload) {
      title = title || "PrimoUp";
      notificationBody = notificationBody || "Ping (no payload)";
    }

    // If event_type is provided, load template from notification_settings
    if (!isNoPayload && event_type && (!title || !notificationBody)) {
      const { data: settings, error: settingsError } = await supabase
        .from("notification_settings")
        .select("*")
        .eq("event_type", event_type)
        .single();

      if (settingsError) {
        console.error("Error loading notification settings:", settingsError);
      } else if (settings) {
        title = title || settings.title_template;
        notificationBody = notificationBody || settings.body_template;
        icon = icon || settings.icon_url;
      }
    }

    if (!isNoPayload && (!title || !notificationBody)) {
      return new Response(
        JSON.stringify({ error: "Missing title or body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get subscriptions
    let query = supabase.from("push_subscriptions").select("*");

    if (endpoint) {
      query = query.eq("endpoint", endpoint);
    }

    if (device_id) {
      query = query.eq("device_id", device_id);
    }

    if (user_ids && user_ids.length > 0) {
      query = query.in("user_id", user_ids);
    }

    const { data: subscriptions, error: subError } = await query;

    if (subError) {
      console.error("Error fetching subscriptions:", subError);
      throw subError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log("No subscriptions found");
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: "No subscriptions to send to",
          sent: 0,
          failed: 0 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${subscriptions.length} subscriptions to send to`);

    const pushPayload = isNoPayload
      ? null
      : {
          title,
          body: notificationBody,
          icon: icon || "/pwa-192x192.png",
          badge: "/pwa-192x192.png",
          url: url || "/",
        };

    let successCount = 0;
    let failureCount = 0;
    const expiredSubscriptions: string[] = [];
    const mismatchSubscriptions: string[] = [];

    // Send to all subscriptions
    for (const sub of subscriptions) {
      const result = await sendWebPush(
        sub as PushSubscription,
        pushPayload,
        vapidPublicKey,
        vapidPrivateKey,
        vapidSubject
      );

      if (result.success) {
        successCount++;
      } else {
        failureCount++;
        if (result.error === "subscription_expired") {
          expiredSubscriptions.push(sub.id);
        } else if (result.error === 'vapid_mismatch') {
          mismatchSubscriptions.push(sub.id);
        }
      }
    }

    // Remove expired subscriptions
    const toRemove = [...new Set([...expiredSubscriptions, ...mismatchSubscriptions])];
    if (toRemove.length > 0) {
      console.log(
        `Removing ${toRemove.length} invalid subscriptions (expired: ${expiredSubscriptions.length}, vapid_mismatch: ${mismatchSubscriptions.length})`
      );
      await supabase
        .from("push_subscriptions")
        .delete()
        .in("id", toRemove);
    }

    // Log the notification and save to user_notifications
    if (log_notification) {
      const authHeader = req.headers.get("Authorization");
      let sentBy = null;
      
      if (authHeader) {
        const token = authHeader.replace("Bearer ", "");
        const { data: { user } } = await supabase.auth.getUser(token);
        sentBy = user?.id || null;
      }

      await supabase.from("notification_logs").insert({
        event_type: event_type || "manual",
        title,
        body: notificationBody,
        url: url || "/",
        recipients_count: subscriptions.length,
        success_count: successCount,
        failure_count: failureCount,
        sent_by: sentBy,
      });

      // Save notification to each user's notification inbox
      const userIdsToNotify = subscriptions
        .filter((sub) => sub.user_id)
        .map((sub) => sub.user_id);
      
      // Get unique user IDs
      const uniqueUserIds = [...new Set(userIdsToNotify)];
      
      if (uniqueUserIds.length > 0) {
        const userNotifications = uniqueUserIds.map((userId) => ({
          user_id: userId,
          title: title!,
          body: notificationBody!,
          url: url || null,
          event_type: event_type || "manual",
        }));

        const { error: insertError } = await supabase
          .from("user_notifications")
          .insert(userNotifications);
        
        if (insertError) {
          console.error("Error saving user notifications:", insertError);
        } else {
          console.log(`Saved notifications for ${uniqueUserIds.length} users`);
        }
      }
    }

    console.log(`Push notification results: ${successCount} sent, ${failureCount} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        failed: failureCount,
        total: subscriptions.length,
        expired_removed: expiredSubscriptions.length,
        vapid_mismatch_removed: mismatchSubscriptions.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error in send-push-notification:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
