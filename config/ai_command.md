---
name: ai_command
description: Log command terminal/CLI yang pernah dijalankan
metadata:
  type: reference
---

## Command Log

### Project Init & Setup
```bash
# 1. Create Expo project (28 Mei 2026)
npx create-expo-app@latest mynotes --template blank-typescript

# 2. Masuk folder project
cd mynotes

# 3. Install dependencies inti
npx expo install expo-sqlite expo-notifications expo-local-authentication
npx expo install expo-file-system expo-sharing expo-secure-store
npx expo install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/native-stack
npx expo install react-native-paper react-native-svg react-native-chart-kit
npx expo install @react-native-async-storage/async-storage react-native-safe-area-context react-native-screens

# 4. Install Expo Router (file-based routing)
npx expo install expo-router expo-linking

# 5. Install vector icons
npm install @expo/vector-icons --legacy-peer-deps

# 6. Buat folder struktur
mkdir -p app/\(tabs\) components contexts constants hooks services database

# 7. Install color picker
npm install react-native-wheel-color-picker --legacy-peer-deps

# 8. Download UI/UX Pro Max Skill
git clone --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git /tmp/ui-ux-skill
cp -r /tmp/ui-ux-skill/.claude/skills/ui-ux-pro-max/* .claude/skills/ui-ux-pro-max/
```

### Development
```bash
# Run development build (Android fisik, sekali saja)
npx expo run:android

# Run after build (Metro bundler)
npx expo start
npx expo start -c         # clear cache + restart

# Shortcut di Metro:
# a = open Android
# r = reload
# Shift+R = clear cache + reload
```

### Build APK Release - Step by Step

#### Langkah 1: Buat Keystore (CUKUP SEKALI SAJA)
```bash
cd C:\project\Mynotes\mynotes\android
keytool -genkey -v -keystore mynotes-release.keystore -alias mynotes -keyalg RSA -keysize 2048 -validity 10000 -storepass mynotes123 -keypass mynotes123 -dname "CN=Mynotes, OU=Dev, O=MynotesApp, L=Jakarta, ST=Jakarta, C=ID"
cp mynotes-release.keystore app/mynotes-release.keystore
```

#### Langkah 2: Build APK Release (arm64-v8a saja - ukuran ~48MB)
```bash
cd C:\project\Mynotes\mynotes\android
./gradlew app:assembleRelease -x lint -x test -PreactNativeArchitectures=arm64-v8a
```

#### Langkah 3: Install APK ke Android (via USB ADB)
```bash
adb install -r C:\project\Mynotes\mynotes\android\app\build\outputs\apk\release\app-release.apk
```

---

### Build AAB Release (Ukuran lebih kecil ~32MB) - Step by Step

#### Langkah 1: Build AAB
```bash
cd C:\project\Mynotes\mynotes\android
./gradlew app:bundleRelease -x lint -x test -PreactNativeArchitectures=arm64-v8a
```
Hasil: `android/app/build/outputs/bundle/release/app-release.aab`

#### Langkah 2: Generate APKS dari AAB (pake bundletool)
```bash
cd C:\project\Mynotes\mynotes\android
java -jar bundletool-all-1.18.1.jar build-apks --bundle=app/build/outputs/bundle/release/app-release.aab --output=app-release.apks --ks=app/mynotes-release.keystore --ks-pass=pass:mynotes123 --ks-key-alias=mynotes --key-pass=pass:mynotes123
```
Hasil: `android/app-release.apks` (~44MB)

#### Langkah 3: Install AAB ke HP (via ADB + bundletool)
```bash
cd C:\project\Mynotes\mynotes\android
java -jar bundletool-all-1.18.1.jar install-apks --apks=app-release.apks
```

**Catatan:** Device harus terhubung & USB Debugging ON. Cek dengan `adb devices`.

---

### Build APK/AAB CEPAT (Full command dalam 1 baris)

#### Build APK lalu install langsung:
```bash
cd "C:\project\Mynotes\mynotes\android" && ./gradlew app:assembleRelease -x lint -x test -PreactNativeArchitectures=arm64-v8a && adb install -r app/build/outputs/apk/release/app-release.apk
```

#### Build AAB:
```bash
cd C:\project\Mynotes\mynotes\android && ./gradlew app:bundleRelease -x lint -x test -PreactNativeArchitectures=arm64-v8a
```

#### Build AAB + install ke HP (full sequence):
```bash
cd C:\project\Mynotes\mynotes\android && \
  ./gradlew app:bundleRelease -x lint -x test -PreactNativeArchitectures=arm64-v8a && \
  java -jar bundletool-all-1.18.1.jar build-apks --bundle=app/build/outputs/bundle/release/app-release.aab --output=app-release.apks --ks=app/mynotes-release.keystore --ks-pass=pass:mynotes123 --ks-key-alias=mynotes --key-pass=pass:mynotes123 && \
  java -jar bundletool-all-1.18.1.jar install-apks --apks=app-release.apks
```

#### Build APK (semua arsitektur - ukuran besar):
```bash
cd C:\project\Mynotes\mynotes\android && ./gradlew app:assembleRelease -x lint -x test
```

#### Build APK via Expo CLI:
```bash
cd C:\project\Mynotes\mynotes && npx expo run:android --variant release
```

---

### Build Debug APK
```bash
cd C:\project\Mynotes\mynotes\android && ./gradlew app:assembleDebug -x lint -x test
# Lokasi: android/app/build/outputs/apk/debug/app-debug.apk
```

---

### Optimasi Ukuran AAB (sudah diterapkan ✅)

Konfigurasi di `android/gradle.properties`:
```properties
reactNativeArchitectures=arm64-v8a
expo.gif.enabled=false
EX_DEV_CLIENT_NETWORK_INSPECTOR=false
expo.useLegacyPackaging=true
```

Konfigurasi di `android/app/build.gradle` (release block):
```groovy
release {
    minifyEnabled true          # R8 code shrinking
    shrinkResources true        # Hapus resource tak terpakai
    proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"
    crunchPngs true             # Kompres PNG
}
```

Konfigurasi di `android/app/proguard-rules.pro`:
```pro
# Remove logging in release
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}
```

Perbandingan Ukuran:
| Format | Ukuran | Keterangan |
|--------|--------|------------|
| APK (all archs)  | ~90MB+ | Build awal tanpa optimasi |
| APK (arm64-v8a)  | ~48MB  | Hanya satu arsitektur |
| AAB (arm64-v8a)  | ~32MB  | AAB + R8 + shrink + legacy packaging |

---

### EAS Build (Expo Cloud / Local)
```bash
npm install -g eas-cli
npx eas login
npx eas build --platform android --profile production
# --local TIDAK support di Windows
```

### Troubleshooting Build
```bash
# Bersihkan cache Gradle
rm -rf "C:\Users\danus\.gradle\caches"

# Hentikan Gradle daemon
cd android && ./gradlew --stop

# Regenerate native folder
npx expo prebuild --clean

# Cek error lengkap
cd android && ./gradlew app:assembleRelease --stacktrace

# Cari file APK
find android -name "*.apk" -type f
```

### Struktur Folder Final (28 Mei 2026)
```
mynotes/
├── app/
│   ├── _layout.tsx         # Root layout (Stack + SettingsProvider)
│   ├── settings.tsx        # Pengaturan currency, tema, warna aksen
│   ├── categories.tsx      # Manajemen kategori
│   └── (tabs)/
│       ├── _layout.tsx     # Bottom tab navigator
│       ├── index.tsx       # Dashboard
│       ├── finance.tsx     # Catatan Keuangan
│       ├── activities.tsx  # Todo + Journal
│       ├── wishlist.tsx    # Wishlist
│       └── profile.tsx     # Profile + menu
├── components/
│   ├── Button.tsx          # Reusable button (primary/sec/outline/danger)
│   ├── Card.tsx            # Card, StatCard, EmptyState
│   ├── Input.tsx           # Input dengan label + icon + error
│   └── ModalForm.tsx       # Bottom sheet modal dengan animasi spring
├── constants/
│   ├── theme.ts            # LightColors, DarkColors, Spacing, Typography, Shadow
│   └── currencies.ts       # Daftar mata uang + formatter
├── contexts/
│   └── SettingsContext.tsx  # Global state: currency, theme, tabColor (persist AsyncStorage)
├── hooks/
│   ├── useColors.ts        # Dynamic colors berdasarkan theme + tabColor
│   └── useCurrency.ts      # Format currency berdasarkan settings
├── database/
│   └── index.ts            # SQLite init + 10 tabel + seed categories
└── services/               # (siap untuk API investing)
```

### Database Tables
```sql
-- 10 tabel sudah dibuat:
categories, transactions, budgets, debts, todos,
journals, wishlists, tradings, investings

-- Seed data: 8 kategori default (Makanan, Transport, Belanja, dll)
```

### Fitur Selesai
✅ CRUD Transaksi (Finance)
✅ CRUD Todo + Daily Journal (Activities)
✅ CRUD Wishlist
✅ CRUD Kategori (Pengeluaran/Pemasukan + warna)
✅ Dashboard (saldo, stat, todo overview)
✅ Settings (mata uang, tema light/dark/system, warna aksen color picker)
✅ Bottom Nav 5 tab (dynamic colors + safe area)
✅ Dark Mode penuh (semua screen)
✅ Format currency dinamis (IDR/USD/EUR/dll)
✅ Design system reusable (theme constants + components)