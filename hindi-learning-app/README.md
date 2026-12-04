# Hindi Learning App — iPhone IPA + Android APK (bina Mac ke)

Learn Hindi with Tamil and English meanings, audio in Hindi/Tamil/English, a live translator (Google Translate + MyMemory fallback), 1,522 words across 3 levels (Learn Basic 350, Phrases 568, Sentences 604), Next/Previous paging, and a Learned section with saved progress.

**Capacitor project → GitHub → Codemagic (free cloud Mac/Linux) → unsigned IPA + debug APK → AltStore (PC) → iPhone / Android**

## Step 1 — GitHub
Repo: `HarshRun` (owner harshharsh90906-star), branch `main`. Project files yahin hain (`hindi-learning-app/`); `node_modules` mat dalna.

## Step 2 — Codemagic pe free builds
1. codemagic.io pe **Sign up with GitHub** karo.
2. **Add application** → GitHub → `HarshRun` repo select karo.
3. iOS ke liye workflow: **iOS unsigned IPA (Hindi Learning App)** → **Start new build**.
4. Android ke liye workflow: **Android APK (Hindi Learning App)** → **Start new build**.
5. Build khatam hote hi **Artifacts** me `HindiLearningApp-unsigned.ipa` aur `HindiLearningApp-debug.apk` milega — download karo.

## Step 3 — Install karo
- iPhone: AltStore (PC) se unsigned IPA sideload karo. Free Apple ID se install ki hui app har 7 din me expire hoti hai; AltServer Wi-Fi pe khud refresh kar deta hai.
- Android: APK ko phone me copy karke install karo (unknown sources allow karna pad sakta hai).
