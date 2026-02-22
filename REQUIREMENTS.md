# System Requirements & Permissions

## Prerequisites

- **Browser**: Google Chrome version 88 or higher (supports Manifest V3).
- **OS**: Windows, macOS, Linux, or ChromeOS.
- **Internet**: Required only for browsing; the extension itself works offline.

## Development Environment

If you wish to modify the code:
- **Text Editor**: VS Code, Sublime Text, or Notepad++.
- **Knowledge**: Basic JavaScript (ES6+), HTML5, CSS3.
- **Build Tools**: None required! This project uses vanilla JavaScript (ES Modules).

## Permissions Explained

PrivacyLens requests the minimum permissions needed to protect you. Here is why we need them:

### Core Permissions
| Permission | Purpose |
|------------|---------|
| `storage` | To save your tracking logs and settings locally on your device. |
| `cookies` | To detect and analyze tracking cookies set by websites. |
| `webNavigation` | To record when you visit a page for the timeline view. |
| `management` | To audit your *other* installed extensions for security risks. |
| `scripting` | To inject the privacy interceptor into web pages to catch fingerprinting. |

### Optional Permissions
| Permission | Purpose |
|------------|---------|
| `privacy` | Required only if you enable "Block 3rd Party Cookies". |
| `declarativeNetRequest` | Required only if you enable "Strip Tracking Parameters". |

## Performance

- **Memory**: Optimized to use < 50MB RAM in background.
- **CPU**: Observers are throttled to prevent page slowdowns.
- **Storage**: Logs are auto-rotated (FIFO) to keep storage footprint low.
