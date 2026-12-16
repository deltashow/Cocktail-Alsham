const DB_URL = "https://cocktail-alsham-default-rtdb.firebaseio.com/";
const CASHIER_PIN = "5778";
const MAX_PAID_VISITS = 4; // 4 زيارات + الزيارة الـ 5 مجاناً

const BRANCHES = {
  1: {
    name: "الفرع الأول — المركزية",
    address: "المركزية - أمام البنك الأهلي - بجوار حرب",
    phone: "01035415910",
    mapUrl: ""
  },
  2: {
    name: "الفرع الثاني — سافانا دمياط الجديدة",
    address: "سافانا - دمياط الجديدة",
    phone: "01094563667",
    mapUrl: "https://maps.app.goo.gl/CkEYwHyMvmn9YzH49?g_st=ic"
  }
};

let lastCustomerData = null;
let latestCardDataUrl = "";
let isCashierBusy = false;

function loopExistingGallerySlides() {
  const track = document.getElementById("marqueeTrack");
  if (!track || track.dataset.duplicated === "true") return;

  const originalItems = Array.from(track.children);
  originalItems.forEach((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
  });

  track.dataset.duplicated = "true";
}

function cleanPhone(phone) {
  return (phone || "").replace(/\D/g, "");
}

function normalizeStamps(value) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return Math.min(MAX_PAID_VISITS, parsed);
}

function formatEgyptianWhatsApp(phone) {
  let cleaned = cleanPhone(phone);
  if (cleaned.startsWith("20") && cleaned.length === 12) {
    return cleaned;
  }
  if (cleaned.startsWith("01") && cleaned.length === 11) {
    return "2" + cleaned;
  }
  if (cleaned.startsWith("1") && cleaned.length === 10) {
    return "20" + cleaned;
  }
  return cleaned;
}

function promptCashierLogin() {
  const entered = prompt("ادخل الرقم السري للكاشير:");
  if (entered === null) return;
  if (entered.trim() === CASHIER_PIN) {
    document.getElementById("cashierPanel").classList.remove("hidden");
    document.getElementById("toggleCashierBtn").classList.add("hidden");
  } else {
    alert("الرقم السري غير صحيح!");
  }
}

function logoutCashier() {
  document.getElementById("cashierPanel").classList.add("hidden");
  document.getElementById("toggleCashierBtn").classList.remove("hidden");
}

function renderCard(data, showGeneratedImage = false) {
  const stamps = normalizeStamps(data?.stamps);
  const freeReady = stamps >= MAX_PAID_VISITS;

  document.getElementById("custName").textContent = data?.name || "ضيفنا العزيز";
  document.getElementById("custPhone").textContent = data?.phone || "-";

  const grid = document.getElementById("stampsGrid");
  grid.innerHTML = "";

  for (let i = 1; i <= MAX_PAID_VISITS; i++) {
    const div = document.createElement("div");
    div.className = "stamp" + (i <= stamps ? " active" : "");
    div.textContent = i <= stamps ? "✓ " + i : i;
    grid.appendChild(div);
  }

  const freeDiv = document.createElement("div");
  freeDiv.className = "stamp free";
  freeDiv.textContent = freeReady ? "مجاني!" : "5";
  grid.appendChild(freeDiv);

  const statusEl = document.getElementById("statusText");
  if (freeReady) {
    statusEl.textContent = "مبروك! معاك زيارة خامسة مجانية جاهزة للصرف من كوكتيل الشام.";
  } else {
    const left = Math.max(0, MAX_PAID_VISITS - stamps);
    statusEl.textContent = `معاك ${stamps} من ${MAX_PAID_VISITS} أختام — باقي ${left} للزيارة الـ 5 مجاناً.`;
  }

  if (showGeneratedImage && data?.phone && data.phone !== "-") {
    generateCardImage({
      name: data?.name || "عميل كوكتيل الشام",
      phone: data.phone,
      stamps,
      freeReady
    });
  }
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function generateCardImage({ name, phone, stamps, freeReady }) {
  const canvas = document.getElementById("cardCanvas");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#d4af37";
  ctx.lineWidth = 10;
  drawRoundRect(ctx, 18, 18, w - 36, h - 36, 28);
  ctx.stroke();

  ctx.fillStyle = "#1b5e20";
  drawRoundRect(ctx, 36, 36, w - 72, 110, 20);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px Tahoma, Arial";
  ctx.textAlign = "right";
  ctx.fillText("كوكتيل الشام — كارت الزيارات", w - 65, 92);

  ctx.fillStyle = "#ffe082";
  ctx.font = "bold 20px Tahoma, Arial";
  ctx.fillText("اجمع 4 زيارات واحصل على الـ 5 مجاناً", w - 65, 126);

  ctx.fillStyle = "#4e342e";
  ctx.font = "bold 26px Tahoma, Arial";
  ctx.fillText(`الاسم: ${name}`, w - 60, 195);
  ctx.fillText(`رقم الهاتف: ${phone}`, w - 60, 235);

  const boxWidth = 140;
  const boxHeight = 115;
  const gap = 22;
  const totalWidth = boxWidth * 5 + gap * 4;
  const startX = (w - totalWidth) / 2;
  const startY = 270;

  for (let i = 1; i <= 5; i++) {
    const x = startX + (4 - (i - 1)) * (boxWidth + gap);
    const isFifth = i === 5;
    const isDone = i <= stamps;

    if (isFifth) {
      ctx.fillStyle = freeReady ? "#ef6c00" : "#f59e0b";
    } else if (isDone) {
      ctx.fillStyle = "#1b5e20";
    } else {
      ctx.fillStyle = "#ffffff";
    }

    drawRoundRect(ctx, x, startY, boxWidth, boxHeight, 18);
    ctx.fill();

    ctx.strokeStyle = isFifth ? "#1b5e20" : "#d4af37";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = isFifth || isDone ? "#ffffff" : "#4e342e";
    ctx.textAlign = "center";
    ctx.font = "bold 26px Tahoma, Arial";
    const label = isFifth ? (freeReady ? "مجاني!" : "الـ 5 مجاناً") : isDone ? `✓ ${i}` : `${i}`;
    ctx.fillText(label, x + boxWidth / 2, startY + 66);
  }

  ctx.fillStyle = "#4e342e";
  ctx.textAlign = "center";
  ctx.font = "bold 18px Tahoma, Arial";
  ctx.fillText("الفرع 1: المركزية أمام البنك الأهلي (01035415910)  |  الفرع 2: سافانا دمياط الجديدة (01094563667)", w / 2, 445);

  finalizeGeneratedCard();

  const logoImg = new Image();
  logoImg.onload = () => {
    const maxW = 140;
    const maxH = 88;
    const ratio = Math.min(maxW / (logoImg.naturalWidth || 1), maxH / (logoImg.naturalHeight || 1));
    const drawW = (logoImg.naturalWidth || maxW) * ratio;
    const drawH = (logoImg.naturalHeight || maxH) * ratio;
    const drawX = 115 - drawW / 2;
    const drawY = 91 - drawH / 2;

    ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
    finalizeGeneratedCard();
  };
  logoImg.src = "imges/logo.png";
}

function finalizeGeneratedCard() {
  const canvas = document.getElementById("cardCanvas");
  const imgEl = document.getElementById("generatedCardImg");
  const wrapEl = document.getElementById("generatedCardWrap");

  try {
    latestCardDataUrl = canvas.toDataURL("image/png");
    imgEl.src = latestCardDataUrl;
    wrapEl.classList.remove("hidden");
  } catch (err) {
    wrapEl.classList.remove("hidden");
  }
}

function downloadLoyaltyCardImage() {
  if (!latestCardDataUrl) return alert("استخرج الكارت أولاً");
  const link = document.createElement("a");
  const phone = cleanPhone(lastCustomerData?.phone || document.getElementById("lookupPhone").value) || "card";
  link.download = `cocktail-alsham-${phone}.png`;
  link.href = latestCardDataUrl;
  link.click();
}

async function fetchCustomer(phone) {
  const key = cleanPhone(phone);
  if (!key) return null;
  try {
    const res = await fetch(`${DB_URL}/customers/${key}.json?t=${Date.now()}`, {
      cache: "no-store"
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

async function saveCustomer(phone, payload) {
  const key = cleanPhone(phone);
  if (!key) return;
  try {
    await fetch(`${DB_URL}/customers/${key}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    // تجاهل خطأ الشبكة المؤقت وإكمال العرض محلياً
  }
}

async function loadCustomer() {
  const phone = document.getElementById("lookupPhone").value;
  const nameInput = document.getElementById("lookupName").value.trim();
  const key = cleanPhone(phone);
  if (!key) return alert("اكتب رقم هاتف صحيح لاستخراج الكارت");

  const data = await fetchCustomer(key);
  const currentStamps = normalizeStamps(data?.stamps);
  const record = {
    phone: key,
    name: nameInput || data?.name || "عميل كوكتيل الشام",
    stamps: currentStamps,
    freeReady: currentStamps >= MAX_PAID_VISITS
  };

  lastCustomerData = record;
  renderCard(record, true);
}

async function addStamp() {
  if (isCashierBusy) return;
  const phone = document.getElementById("cashierPhone").value;
  const nameInput = document.getElementById("cashierName").value.trim();
  const key = cleanPhone(phone);
  const msg = document.getElementById("cashierMsg");
  if (!key) return alert("اكتب رقم هاتف العميل");

  isCashierBusy = true;
  try {
    const fetched = await fetchCustomer(key);
    const sameAsLast = lastCustomerData && cleanPhone(lastCustomerData.phone) === key;

    let baseStamps = 0;
    if (fetched && typeof fetched.stamps !== "undefined") {
      baseStamps = normalizeStamps(fetched.stamps);
    } else if (sameAsLast) {
      baseStamps = normalizeStamps(lastCustomerData.stamps);
    }

    const currentName = nameInput || fetched?.name || (sameAsLast ? lastCustomerData.name : "") || "عميل كوكتيل الشام";

    if (baseStamps >= MAX_PAID_VISITS) {
      const readyRecord = {
        phone: key,
        name: currentName,
        stamps: MAX_PAID_VISITS,
        freeReady: true
      };
      lastCustomerData = readyRecord;
      msg.textContent = "العميل عنده زيارة خامسة مجانية جاهزة للصرف بالفعل!";
      renderCard(readyRecord, true);
      return;
    }

    const nextStamps = normalizeStamps(baseStamps + 1);
    const updated = {
      phone: key,
      name: currentName,
      stamps: nextStamps,
      freeReady: nextStamps >= MAX_PAID_VISITS
    };

    lastCustomerData = updated;
    renderCard(updated, true);

    if (updated.freeReady) {
      msg.textContent = "اكتملت 4 زيارات! العميل يستحق الزيارة الـ 5 مجاناً.";
    } else {
      msg.textContent = `تم إضافة زيارة. الإجمالي الآن: ${updated.stamps} من ${MAX_PAID_VISITS}.`;
    }

    await saveCustomer(key, updated);
  } finally {
    isCashierBusy = false;
  }
}

async function redeemFree() {
  if (isCashierBusy) return;
  const phone = document.getElementById("cashierPhone").value;
  const nameInput = document.getElementById("cashierName").value.trim();
  const key = cleanPhone(phone);
  const msg = document.getElementById("cashierMsg");
  if (!key) return alert("اكتب رقم هاتف العميل");

  isCashierBusy = true;
  try {
    const fetched = await fetchCustomer(key);
    const current = {
      phone: key,
      name: nameInput || fetched?.name || lastCustomerData?.name || "عميل كوكتيل الشام",
      stamps: 0,
      freeReady: false
    };

    lastCustomerData = current;
    renderCard(current, true);
    msg.textContent = "تم صرف الزيارة الـ 5 المجانية وتصفير الكارت لدورة جديدة.";
    await saveCustomer(key, current);
  } finally {
    isCashierBusy = false;
  }
}

async function resetCard() {
  if (isCashierBusy) return;
  const phone = document.getElementById("cashierPhone").value;
  const nameInput = document.getElementById("cashierName").value.trim();
  const key = cleanPhone(phone);
  const msg = document.getElementById("cashierMsg");
  if (!key) return alert("اكتب رقم هاتف العميل");

  isCashierBusy = true;
  try {
    const fetched = await fetchCustomer(key);
    const current = {
      phone: key,
      name: nameInput || fetched?.name || lastCustomerData?.name || "عميل كوكتيل الشام",
      stamps: 0,
      freeReady: false
    };

    lastCustomerData = current;
    renderCard(current, true);
    msg.textContent = "تم تصفير الكارت بنجاح.";
    await saveCustomer(key, current);
  } finally {
    isCashierBusy = false;
  }
}

function openWhatsApp() {
  const rawPhone = lastCustomerData?.phone || document.getElementById("cashierPhone").value;
  const key = cleanPhone(rawPhone);
  if (!key) return alert("اكتب رقم هاتف العميل أولاً");

  const waPhone = formatEgyptianWhatsApp(key);
  const name = lastCustomerData?.name || document.getElementById("cashierName").value.trim() || "ضيفنا العزيز";
  const siteUrl = window.location.href.split("?")[0];
  let text = "";

  if (lastCustomerData?.freeReady) {
    text = `أهلاً بيك يا ${name} في كوكتيل الشام 🍹✨\nمبروك! كملت 4 زيارات ومعاك زيارة خامسة مجانية جاهزة ليك في أي فرع من فروعنا:\n- المركزية: أمام البنك الأهلي بجوار حرب\n- سافانا: دمياط الجديدة\nتقدر تتابع وتستخرج صورة كارتك من هنا:\n${siteUrl}`;
  } else {
    const stampsCount = normalizeStamps(lastCustomerData?.stamps);
    const left = Math.max(0, MAX_PAID_VISITS - stampsCount);
    text = `أهلاً بيك يا ${name} في كوكتيل الشام 🍹✨\nمعاك دلوقتي ${stampsCount} من ${MAX_PAID_VISITS} زيارات، وباقي لك ${left} على زيارتك الـ 5 مجاناً.\nتابع واستخرج صورة كارتك من هنا:\n${siteUrl}`;
  }

  window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, "_blank");
}

function contactBranchWhatsApp(branchId) {
  const branch = BRANCHES[branchId] || BRANCHES[1];
  const waPhone = formatEgyptianWhatsApp(branch.phone);
  const text = encodeURIComponent(`أهلاً بكوكتيل الشام (${branch.address}) 🍹`);
  window.open(`https://wa.me/${waPhone}?text=${text}`, "_blank");
}

window.addEventListener("DOMContentLoaded", async () => {
  loopExistingGallerySlides();

  setTimeout(() => {
    const splash = document.getElementById("introSplash");
    if (splash) splash.classList.add("hide");
  }, 1400);

  const params = new URLSearchParams(window.location.search);
  const urlPhone = params.get("phone");
  if (urlPhone) {
    document.getElementById("lookupPhone").value = urlPhone;
    await loadCustomer();
  } else {
    renderCard({ name: "كوكتيل الشام", phone: "-", stamps: 0, freeReady: false }, false);
  }
});