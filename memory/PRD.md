# Twitch Giveaway + Roulette App - PRD

## Original Problem Statement
Build a production-ready Twitch Giveaway + Roulette web application for channel DASHA_DAST2_RAZA with:
- Giveaway mode (entry timer, entry modes: any message/!join/+/keyword, winner selection, cooldowns)
- Roulette mode (wheel spin, classic/elimination modes)
- Winner modal with response timer
- Settings panel with tabs (Theme, Background, Colors, Snowflakes, Sound, OBS Overlay)
- MongoDB persistence
- Anonymous Twitch chat connection (read-only)
- Glassmorphism design with pink-purple-fuchsia palette

## User Personas
1. **Twitch Streamer** - Runs giveaways during streams, needs easy-to-use interface
2. **Stream Moderator** - Helps manage giveaways and verify winners
3. **Viewers** - Participate in giveaways via chat commands

## Core Requirements (Static)
- [x] Read-only Twitch chat connection using tmi.js
- [x] Entry modes: Any message, + only, !join command, Custom keyword
- [x] Winner cooldown system (24h default, configurable)
- [x] Roulette wheel with Classic and Elimination modes
- [x] Winner modal with response timer and follow age check
- [x] Settings persistence in MongoDB
- [x] CSV export for winners
- [x] OBS overlay mode
- [x] Animated snowflakes (configurable)
- [x] Dark/Light theme support
- [x] VIP/Mod/Sub badge styling

## Architecture
- **Frontend**: React 19, tmi.js, react-custom-roulette, framer-motion, canvas-confetti
- **Backend**: FastAPI, Motor (async MongoDB), python-socketio
- **Database**: MongoDB
- **Styling**: TailwindCSS, Glassmorphism design system

## What's Been Implemented (January 2025)

### Backend APIs
- GET/PUT /api/settings - Settings management
- GET/POST/DELETE /api/participants - Participant management
- GET/POST /api/winners - Winner tracking
- GET /api/winners/export - CSV export
- POST /api/pick-winner - Random winner selection
- GET /api/cooldown/{username} - Cooldown check
- WebSocket /api/ws - Real-time updates

### Frontend Features
- Giveaway mode with configurable entry modes
- Roulette wheel with spin animation
- Winner modal with countdown timer
- Settings modal with 6 tabs
- Animated snowflakes overlay
- Twitch chat display with badge styling
- Participants and Winners panels
- Export to CSV functionality

## Prioritized Backlog

### P0 (Critical)
- [x] Core giveaway functionality
- [x] Winner selection and modal
- [x] Twitch chat integration
- [x] MongoDB persistence

### P1 (High)
- [x] Roulette wheel
- [x] Settings persistence
- [x] Snowflakes animation
- [x] OBS overlay mode

### P2 (Medium)
- [ ] Sound upload for wheel spin
- [ ] Custom follow age API integration
- [ ] Subscription tier filtering
- [ ] Multiple simultaneous giveaways

### P3 (Low)
- [ ] Chat commands for moderators
- [ ] Webhook notifications
- [ ] Analytics dashboard
- [ ] Multi-language support

## Next Tasks
1. Add sound file upload for custom wheel spin sound
2. Implement subscription tier filtering for entry modes
3. Add channel points integration (when API available)
4. Create README with deployment instructions
