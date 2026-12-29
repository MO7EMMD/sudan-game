import { createClient } from "../vendor/supabase.module.js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config.js";

const listeners = new Set();

let client = null;
let user = null;
let save = null;
let status = "الحسابات غير مربوطة بعد. تقدر تلعب كضيف.";

function configured() {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

function emit() {
  const snapshot = getAccountState();
  listeners.forEach((fn) => fn(snapshot));
}

function setStatus(text) {
  status = text;
  emit();
}

function arabicAuthError(error) {
  const message = String(error?.message || error || "");
  if (/invalid login credentials/i.test(message)) return "البريد أو كلمة المرور غير صحيحة.";
  if (/already registered|already been registered/i.test(message)) return "هذا البريد مسجّل من قبل. سجّل الدخول.";
  if (/password/i.test(message) && /least|short|weak/i.test(message)) return "كلمة المرور قصيرة. استخدم 6 أحرف على الأقل.";
  if (/email/i.test(message) && /invalid/i.test(message)) return "اكتب بريد إلكتروني صحيح.";
  if (/confirm/i.test(message)) return "أكّد بريدك من الرسالة، بعدين سجّل الدخول.";
  return "ما قدرنا نكمّل الطلب. جرّب مرة ثانية.";
}

export function getAccountState() {
  return {
    configured: configured(),
    signedIn: Boolean(user),
    email: user?.email || "",
    userId: user?.id || "",
    save,
    status,
  };
}

export function onAccountChange(fn) {
  listeners.add(fn);
  fn(getAccountState());
  return () => listeners.delete(fn);
}

async function refreshUser() {
  if (!client) {
    user = null;
    return null;
  }
  const { data, error } = await client.auth.getUser();
  if (error) {
    user = null;
    return null;
  }
  user = data.user || null;
  return user;
}

export async function loadSave() {
  save = null;
  if (!client || !user) {
    emit();
    return null;
  }
  const { data, error } = await client
    .from("nile_saves")
    .select("x,y,z,heading,tea_count,tea_ids,in_vehicle,vehicle_kind,updated_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    setStatus("تعذّر تحميل الحفظ. اللعب كضيف ما زال متاح.");
    return null;
  }
  save = data || null;
  setStatus(save ? "تم تحميل حفظك." : "ما في حفظ سابق. ابدأ لفة جديدة.");
  return save;
}

export async function writeSave(progress) {
  if (!client || !user || !progress) return { ok: false, reason: "signed-out" };
  const row = {
    user_id: user.id,
    x: progress.x,
    y: progress.y,
    z: progress.z,
    heading: progress.heading,
    tea_count: progress.teaCount,
    tea_ids: progress.teaIds,
    in_vehicle: progress.inVehicle,
    vehicle_kind: progress.inVehicle ? progress.vehicleKind : null,
    updated_at: new Date().toISOString(),
  };
  const { error } = await client.from("nile_saves").upsert(row, { onConflict: "user_id" });
  if (error) {
    setStatus("تعذّر حفظ التقدم.");
    return { ok: false, reason: error.message };
  }
  save = row;
  setStatus("تم حفظ التقدم.");
  return { ok: true };
}

export async function initAccounts() {
  if (!configured()) {
    setStatus("الحسابات غير مربوطة بعد. تقدر تلعب كضيف.");
    return getAccountState();
  }
  client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  await refreshUser();
  if (user) await loadSave();
  else setStatus("العب كضيف، أو أنشئ حساب عشان تحفظ تقدمك.");
  client.auth.onAuthStateChange(async (event) => {
    if (event === "SIGNED_OUT") {
      user = null;
      save = null;
      setStatus("خرجت من الحساب. تقدر تكمل كضيف.");
      return;
    }
    if (event === "SIGNED_IN" || event === "USER_UPDATED") {
      await refreshUser();
      if (user) await loadSave();
    }
  });
  return getAccountState();
}

export async function signUp(email, password) {
  if (!client) {
    setStatus("الحسابات غير مربوطة بعد.");
    return { ok: false };
  }
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) {
    setStatus(arabicAuthError(error));
    return { ok: false };
  }
  if (data.session) {
    await refreshUser();
    await loadSave();
    setStatus("تم إنشاء الحساب.");
    return { ok: true, signedIn: true };
  }
  setStatus("تم إنشاء الحساب. إذا وصلك تأكيد، أكّد البريد ثم سجّل الدخول.");
  return { ok: true, signedIn: false };
}

export async function signIn(email, password) {
  if (!client) {
    setStatus("الحسابات غير مربوطة بعد.");
    return { ok: false };
  }
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    setStatus(arabicAuthError(error));
    return { ok: false };
  }
  await refreshUser();
  await loadSave();
  setStatus("تم تسجيل الدخول.");
  return { ok: true, signedIn: Boolean(user) };
}

export async function signOut() {
  if (!client) return;
  await client.auth.signOut();
  user = null;
  save = null;
  setStatus("خرجت من الحساب. تقدر تكمل كضيف.");
}
