# 🔐 BPB Panel Web - Expo Version

BPB Worker Panel adapted for **Expo Web** - Deploy on expo.dev, Vercel, or any Node.js server.

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18
- npm or yarn

### Installation

```bash
# Clone repository
git clone <repo-url>
cd bpb-panel-web

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
nano .env
```

### Development

```bash
# Start development server (web)
npm run web

# Access at http://localhost:19006
```

### Deployment

#### Option 1: Expo Web
```bash
# Build web version
npm run build:web

# Export for deployment
npm run export:web
```

#### Option 2: Vercel
```bash
npm run build:web
# Then deploy 'dist' folder to Vercel
```

#### Option 3: Docker
```bash
docker build -t bpb-panel .
docker run -p 3000:3000 -e UUID=... -e TR_PASS=... bpb-panel
```

## 📱 Features

✅ **Web-based Panel**
- Settings management
- Configuration persistence (SQLite/AsyncStorage)
- JWT authentication

✅ **Expo Compatible**
- Works on Web, iOS, Android
- Native storage (SQLite)
- Responsive UI

✅ **Configuration**
- DNS settings
- Proxy configuration
- Network options

## 🔧 Configuration

Edit `.env` file with your settings:

```env
UUID=your-uuid-here
TR_PASS=your-password
PROXY_IP=your-ip
SUB_PATH=sub
```

## 📦 Tech Stack

- **Framework**: Expo + React Native Web
- **State**: Zustand
- **Database**: SQLite (Expo)
- **Auth**: JWT with jose
- **UI**: React Native StyleSheet

## 📚 Project Structure

```
.
├── src/
│   ├── screens/      # UI screens
│   ├── services/     # Business logic
│   ├── database/     # SQLite setup
│   ├── store/        # Zustand state
│   ├── navigation/   # Router
│   └── App.tsx       # Root component
├── app.json          # Expo config
├── package.json      # Dependencies
└── README.md         # This file
```

## 🔐 Security

- JWT tokens stored securely
- Password hashing ready
- Environment variables for sensitive data

## 🆘 Troubleshooting

### Port already in use
```bash
lsof -i :19006
kill -9 <PID>
```

### Clear cache
```bash
rm -rf node_modules/.bin
npm start -- --reset-cache
```

### Database issues
```bash
rm -rf node_modules
npm install
```

## 📝 License

GPL-3.0

## 🤝 Contributing

Contributions welcome! Please fork and submit PRs.
