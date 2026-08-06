# GriefBridge Application Suite

An integrated memory space application segregated into three primary components: **Web** (React + Vite), **App** (React Native + Expo), and **Backend** (Express / Mock Supabase & PostgreSQL schema).

---

## 📁 Repository Structure

```
.
├── web/        # React Web Application (React + Vite)
├── app/        # Mobile Application (React Native + Expo)
├── backend/    # Backend Service & Supabase DB Schema
└── e2e-tests/  # E2E Testing Suite (Selenium, Appium, Load Testing)
```

---

## 🚀 How to Run the Applications

### 🌐 1. Web Application (React + Vite)
Run from the root directory:
```bash
npm start
# OR
npm run web
```
*Or navigate to the directory:*
```bash
cd web
npm run dev
```

---

### 📱 2. Mobile Application (React Native / Expo)
Run Expo Metro Bundler:
```bash
npm run app
```

Run Expo with Tunnel (for Expo Go on physical devices):
```bash
npm run tunnel
```

*Or navigate to the directory:*
```bash
cd app
npm start
# or npm run tunnel / npm run ios / npm run android
```

---

### ⚙️ 3. Backend Service
Start the backend server (on `http://localhost:54321`):
```bash
npm run backend
```
*Or navigate to the directory:*
```bash
cd backend
npm start
```

---

## 🧪 How to Run Tests & Generate Excel Reports

Run full E2E 610-Test Suite & compile Excel Analysis Report:
```bash
npm test
```

Run Load & Performance Concurrency Benchmark (300 VUs / 60s):
```bash
npm run test:load
```

Run Selenium Web E2E Tests:
```bash
npm run test:web
```

Run Appium Mobile E2E Tests:
```bash
npm run test:mobile
```
