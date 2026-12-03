# Turkey Clock — iPhone IPA (bina Mac ke)

Live Turkey (Istanbul) digital clock with AM/PM, seconds and date.

**Capacitor project → GitHub → Codemagic (free cloud Mac) → unsigned IPA → AltStore (PC) → iPhone**

## Step 1 — GitHub
Repo: `TurkeyClock` (owner harshharsh90906-star). Project files yahin hain; `node_modules` mat dalna (`.gitignore` pehle se hai).

## Step 2 — Codemagic pe free build
1. codemagic.io pe **Sign up with GitHub** karo.
2. **Add application** → GitHub → `TurkeyClock` repo select karo.
3. Workflow: **iOS unsigned IPA** → **Start new build**.
4. Build khatam hote hi **Artifacts** me `TurkeyClock-unsigned.ipa` milega — download karo.

## Step 3 — AltStore se iPhone me install karo
AltStore (PC) se unsigned IPA sideload karo. Free Apple ID se install ki hui app har 7 din me expire hoti hai; AltServer Wi-Fi pe khud refresh kar deta hai.

<!-- build re-trigger: run #1 failed before starting (GitHub macOS runner capacity); re-running via this commit -->
