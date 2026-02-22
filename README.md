# PrivacyLens 🛡️

**See Who Accesses Your Data. Decide What’s Allowed.**

PrivacyLens is a lightweight, privacy-first Chrome Extension (Manifest V3) that provides complete visibility into how websites track you. Built with a modular, 100% client-side architecture, it acts as your personal digital forensic tool.

> **Status**: v1.0.0 (Production Ready)

## ✨ Core Features

### 🔍 Website Data Monitor
Real-time interception and logging of sensitive browser APIs:
- **Canvas Fingerprinting**: Detects silent captures of your screen/canvas data.
- **Microphone & Audio**: Monitors `AudioContext` usage often used for audio fingerprinting.
- **Storage & Cookies**: Logs reads/writes to `localStorage`, `sessionStorage`, and `cookies`.
- **Clipboard**: Alerts you when sites unauthorizedly read from your clipboard.

### 🍪 Cookie Explorer & Guard
- **Visual Explorer**: View, search, and delete specific cookies for any domain.
- **Affiliate Watch**: Automatically scans for and highlights hidden affiliate/tracking links with a red border.
- **Validation**: Ensures cookie names and values strictly adhere to safety standards.

### 🧩 Extension Risk Auditor
- **Shadow Audit**: Analyzes your *other* installed extensions for risky permissions (e.g., `<all_urls>`, `webRequest`).
- **Network Monitor**: Tracks which external domains your extensions are secretly contacting in the background.

### 🛡️ Unified Dashboard
- **Privacy Timeline**: A chronological feed of every privacy-related event (trackers blocked, storage accessed, etc.).
- **Trust & Transparency**: A self-verification panel proving PrivacyLens itself is safe (no analytics, local-only storage).
- **Export Data**: Download your entire privacy log as JSON for offline analysis.

### 🎛️ Privacy Controls
- **Block 3rd-Party Cookies**: Hardens browser settings against cross-site tracking.
- **Strip Tracking Params**: automatically removes `utm_source`, `fbclid`, `gclid`, and others from URLs.

## 🚀 Installation

1. Clone or download this repository.
2. Open Google Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked**.
5. Select the `privacylens` folder.

## 🎮 Usage Guide

### 1. The Popup
Click the shield icon in your toolbar for a quick health check of the current site:
- **Risk Score**: A dynamic score (Safe/Low/Warning/Critical) based on observed behaviors.
- **Activity Feed**: Live log of last 10 privacy events.
- **Quick Alerts**: Instant warnings for detected fingerprinting or unsafe extensions.

### 2. The Dashboard
Click "Open Dashboard" in the popup to access the full control center:
- **Timeline**: filterable history of all tracking attempts.
- **Cookie Explorer**: Manage your cookies with grainular control.
- **Extension Audit**: See which of your extensions are potential spyware.
- **Settings**: Toggle strict privacy modes (Link Highlighting, Param Stripping).

## 🏗️ Architecture

PrivacyLens is built on a clean, modular **JavaScript (ES Modules)** architecture:

- **Core Engines**: `RuleEngine` (detection logic), `RiskEngine` (scoring algorithms).
- **Services**: `StorageService` (TTL-managed local storage), `EventBus` (real-time UI updates).
- **Interceptors**: Content scripts that run in the `MAIN` world to monkey-patch browser APIs securely.
- **Security**: Strict `Content-Security-Policy`, input sanitization, and `SecurityGuard` validations for all messages.

## 🔒 Privacy Promise

- **100% Client-Side**: No servers. No analytics. No telemetry.
- **Local Storage**: All logs are encrypted and stored in your browser's `chrome.storage.local`.
- **Open Source**: Unminified, readable code for total transparency.

