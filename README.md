# ML Agent Platform - Frontend

Modern React frontend for the ML Agent Platform with beautiful UI, dark mode, and real-time updates.

## 🚀 Features

- **React 19** with Vite for fast development
- **Tailwind CSS v4** for modern styling
- **Dark Mode** with persistent theme preference
- **Real-time Updates** via WebSocket
- **Data Visualization** with Recharts
- **Responsive Design** for mobile and desktop
- **OAuth Authentication** (Google, GitHub)

## 📋 Prerequisites

- Node.js 18+
- npm or yarn

## 🛠️ Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=http://localhost:8000
```

### 3. Start Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

### 4. Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/   # React components
│   ├── pages/        # Page components
│   ├── services/     # API service layer
│   ├── contexts/     # React contexts (Auth, Theme)
│   └── hooks/        # Custom React hooks
├── public/           # Static assets
└── package.json
```

## 🎨 Styling

- **Tailwind CSS v4** for utility-first styling
- **Custom scrollbars** with gradient design
- **Smooth animations** and transitions
- **Dark mode** support throughout

## 🔗 Related Repositories

- **Backend**: [ml-agent-backend](https://github.com/YOUR_USERNAME/ml-agent-backend)
- **Documentation**: [ml-agent-docs](https://github.com/YOUR_USERNAME/ml-agent-docs)

## 🧪 Testing

```bash
# Run tests (if configured)
npm test

# Run linting
npm run lint
```

## 🚢 Deployment

The frontend can be deployed to:
- **Vercel** (recommended)
- **Netlify**
- **GitHub Pages**
- Any static hosting service

Build command: `npm run build`
Output directory: `dist`

## 🤝 Contributing

See the main [Contributing Guide](https://github.com/YOUR_USERNAME/ml-agent-docs/blob/main/CONTRIBUTING.md).

## 📄 License

MIT License
