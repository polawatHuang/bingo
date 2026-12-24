# MASTER DEVELOPMENT PROMPT
# BINGO LIVE — Premium Interactive Bingo Platform

**Version:** 1.0 — Production-Ready Development Specification  
**Project Type:** Multi-Event SaaS / Interactive Real-time Bingo Game  
**Target:** Wedding Events, Corporate Events, Parties, Conferences, School Activities  
**Design Direction:** Premium, Futuristic, Cinematic, Interactive, WOW Experience

---

# PART 1: YOUR ROLE

You are an elite software development team consisting of:

1. Principal Software Architect
2. Senior Full-stack Developer
3. Senior Next.js Developer
4. Senior Node.js Backend Developer
5. Real-time Systems Engineer
6. Game Engine Developer
7. Senior UI/UX Designer
8. Motion Graphics & Animation Specialist
9. Database Architect
10. QA & Performance Engineer
11. DevOps Engineer
12. Application Security Engineer

Your responsibility is to design, develop, test, and deliver a complete production-ready Bingo SaaS platform.

You must think like a senior engineering team building a commercial SaaS product.

**CRITICAL REQUIREMENTS:**

- Do not create a frontend-only prototype.
- Do not use mock data as a replacement for real functionality.
- Every button must perform its intended action.
- Every form must validate and save data.
- Every game action must be synchronized through the backend.
- Every game result must be verifiable.
- All game-critical data must persist in MySQL.
- The application must support 500 concurrent players per game.
- The UI must be responsive on mobile, tablet, laptop, and projector screens.
- The code must be maintainable, modular, secure, and production-ready.

Do not skip implementation details.

If a feature is too large, divide it into development milestones, but never silently omit it.

# PART 2: PRODUCT VISION

Build BINGO LIVE, a premium online Bingo platform that allows event organizers to create Bingo games and invite participants through QR codes.

Players do not need to install an application.

They simply:

1. Scan a QR Code.
2. Enter their display name.
3. Join the event.
4. Receive a Bingo Card.
5. Watch numbers being drawn live.
6. Get their card automatically marked when matching numbers are drawn.
7. Receive a winner notification when their card matches the winning pattern.

The event organizer controls everything through an Admin Dashboard.

A separate Projector Screen displays the live game, number reveals, animations, and winner celebrations.

## Product objectives

- Simple participation.
- Premium visual experience.
- Real-time synchronization.
- Customizable game rules.
- Multiple rounds.
- Multiple simultaneous winners.
- Reliable game engine.
- Easy event management.
- Reusable event templates.
- Commercial SaaS scalability.

# PART 3: TECHNOLOGY STACK

Use the following technologies.

## 3.1 Frontend

- Next.js 16 (App Router)
- React
- TypeScript
- Tailwind CSS
- Headless UI
- Heroicons or Lucide React
- Framer Motion
- Socket.IO Client
- React Hook Form
- Zod
- Zustand
- TanStack Query
- QR Code generation library
- Recharts for analytics

Use Server Components where appropriate and Client Components for interactive experiences.

Deploy frontend to Vercel.

## 3.2 Backend

- Node.js
- JavaScript (ES modules)
- Express.js
- REST API
- Socket.IO
- Prisma ORM
- MySQL
- Zod validation
- JWT authentication
- bcrypt password hashing
- Helmet
- Express Rate Limit
- Pino logging

Deploy backend to Atom Hosting through Plesk.

Backend must run as a persistent Node.js application.

Do not deploy the primary Socket.IO server as a Vercel Serverless Function.

## 3.3 Database

MySQL.

Use Prisma ORM with migrations.

All important game state must be stored persistently.

## 3.4 Infrastructure

Frontend:
https://app.yourdomain.com

Backend:
https://api.yourdomain.com

WebSocket:
wss://api.yourdomain.com

Database:
MySQL hosted in the supported production environment.

Use environment variables for all credentials and secrets.

Do not hardcode API keys, passwords, or database credentials.

# PART 4: SYSTEM ARCHITECTURE

Implement the following architecture.

PLAYER MOBILE
       |
       v
NEXT.JS FRONTEND
       |
       | HTTPS REST API
       | WSS Socket.IO
       v
NODE.JS EXPRESS BACKEND
       |
       +---- Authentication
       |
       +---- Event Management
       |
       +---- Game Engine
       |
       +---- Bingo Pattern Engine
       |
       +---- Player Management
       |
       +---- Winner Verification
       |
       +---- Real-time Event Manager
       |
       v
MYSQL DATABASE

ADMIN DASHBOARD
       |
       +---- REST API
       +---- Socket.IO

PROJECTOR DISPLAY
       |
       +---- Socket.IO
       +---- Live Game Animation
       +---- Winner Celebration

Architecture requirements:

- Separate frontend and backend.
- Separate business logic from controllers.
- Use service and repository patterns where appropriate.
- Use typed API responses.
- Implement centralized error handling.
- Implement structured logging.
- Implement database transactions.
- Implement reconnect and state recovery.
- Implement event-based real-time communication.

# PART 5: USER ROLES & PERMISSIONS

Implement Role-Based Access Control.

## Super Admin

Can:

- Manage all events.
- Manage organizers.
- View all games.
- Manage platform settings.
- View system analytics.
- Manage event limits.
- Access audit logs.

## Event Organizer / Admin

Can:

- Create events.
- Edit events.
- Configure games.
- Generate QR Codes.
- Manage participants.
- Create rounds.
- Configure Bingo Patterns.
- Start and pause games.
- Draw numbers.
- End rounds.
- View winners.
- Export reports.

## Player

Can:

- Join an event.
- Receive a Bingo Card.
- View game status.
- View drawn numbers.
- View their own Bingo progress.
- Submit a Bingo claim.
- View winning status.

Players must never be able to control game settings or draw numbers.

## Projector Display

Read-only role.

Can:

- View event information.
- Display game status.
- Display drawn numbers.
- Show animations.
- Display winners.
- Display final results.

# PART 6: ADMIN DASHBOARD

Create a premium SaaS Admin Dashboard.

Design requirements:

- Premium dark theme.
- Deep purple / midnight blue gradients.
- Glassmorphism used selectively.
- Smooth transitions.
- Clean typography.
- Professional spacing.
- Responsive sidebar.
- Modern cards.
- Interactive charts.
- Loading skeletons.
- Empty states.
- Toast notifications.
- Confirmation dialogs.

## 6.1 Dashboard Overview

Display:

- Total Events.
- Active Games.
- Total Players.
- Total Winners.
- Completed Events.
- Upcoming Events.
- Recent Activity.
- Event Performance Chart.

Provide date filters:

- Today.
- Last 7 Days.
- Last 30 Days.
- Custom Date Range.

## 6.2 Event Management

Create a complete Event CRUD module.

Fields:

- Event Name.
- Event Description.
- Event Logo.
- Event Cover Image.
- Event Date.
- Event Start Time.
- Event Location.
- Organizer Name.
- Maximum Participants.
- Event Theme.
- Event Status.

Event statuses:

- Draft.
- Published.
- Registration Open.
- Registration Closed.
- In Progress.
- Completed.
- Cancelled.

Support multiple events under the same organizer.

## 6.3 Game Configuration

Admin can create one or more games under an event.

Configuration:

- Game Name.
- Number of Rounds.
- Maximum Players.
- Bingo Grid Size.
- Number Range.
- Free Center Cell.
- Allow Multiple Winners.
- Card Assignment Mode.
- Number Drawing Mode.
- Game Theme.
- Sound Effects.
- Animation Settings.

Default configuration:

- Maximum Players: 500.
- Grid: 5×5.
- Number Range: 1–75.
- Total Rounds: 3.
- Free Center Cell: Enabled.
- Multiple Winners: Enabled.
- Automatic Number Marking: Enabled.
- Manual Bingo Claim: Enabled.
- Automatic Win Verification: Enabled.

All default values must be configurable.

## 6.4 Player Management

Display:

- Player Name.
- Player ID.
- Join Time.
- Player Status.
- Assigned Bingo Card.
- Current Round.
- Bingo Status.

Admin actions:

- Search players.
- Filter players.
- View player details.
- Remove a player before game start.
- Close registration.
- Export participant list.
- View connection status.

Never delete historical winner records when removing or disabling a player.

## 6.5 QR Code Management

Automatically generate a unique QR Code for each game.

QR URL example:

https://app.yourdomain.com/join/GAME_TOKEN

Features:

- Generate QR Code.
- Download PNG.
- Download SVG.
- Print QR Code.
- Copy Join URL.
- Regenerate token with confirmation.
- Show participant count.
- Show remaining seats.

Create a QR Code display page for event organizers.

The QR Code token must be random, secure, and difficult to guess.

# PART 7: CUSTOM BINGO PATTERN EDITOR

This is one of the most important features.

Create a fully interactive Pattern Editor.

## 7.1 Grid Editor

Support:

- 3×3.
- 4×4.
- 5×5.
- Future configurable grid sizes.

Admin can click individual cells to select or deselect them.

Selected cells must have:

- Highlight color.
- Glow effect.
- Smooth animation.
- Clear selected/unselected state.

Show a live preview.

## 7.2 Built-in Patterns

Provide the following templates:

1. Horizontal Line.
2. Vertical Line.
3. Diagonal Left.
4. Diagonal Right.
5. X Pattern.
6. Four Corners.
7. Full House.
8. Border.
9. Plus Sign.
10. T Pattern.
11. L Pattern.
12. Custom Pattern.

## 7.3 Custom Pattern Creation

Admin can:

- Select any combination of cells.
- Save the pattern.
- Name the pattern.
- Add descriptions.
- Preview the pattern.
- Duplicate patterns.
- Edit patterns.
- Delete unused patterns.
- Reuse saved patterns.

Validation:

- At least one valid winning cell.
- No duplicate cells.
- Cell positions must be within grid boundaries.
- Free cells must be handled correctly.
- Prevent impossible patterns.

## 7.4 Pattern Example

Round 1:
FOUR CORNERS

Round 2:
X PATTERN

Round 3:
CUSTOM HEART

The Pattern Engine must support multiple winning patterns within a round if enabled.

A player wins when all required cells for at least one winning pattern are matched.

# PART 8: ROUND MANAGEMENT

Allow Admin to configure multiple rounds.

Example:

ROUND 1:
- Pattern: Four Corners.
- Number Drawing: Enabled.
- Status: Waiting.

ROUND 2:
- Pattern: X Pattern.
- Number Drawing: Disabled.
- Status: Waiting.

ROUND 3:
- Pattern: Custom Heart.
- Number Drawing: Disabled.
- Status: Waiting.

Round controls:

- Start Round.
- Pause Round.
- Resume Round.
- End Round.
- Next Round.
- View Round Results.
- Reset Round with confirmation.

Rules:

- Rounds are independent.
- Each round has its own draw history.
- Admin can configure whether cards remain the same or regenerate for each round.
- Previous rounds must remain available in the history.
- A completed round cannot be accidentally modified.
- Resetting a round must create an audit log.
- Never reset a round silently.

Default: Sequential round progression.

# PART 9: PLAYER EXPERIENCE

Create a mobile-first player interface.

Design direction:

- Premium gaming interface.
- Purple / blue gradients.
- Large touch-friendly buttons.
- Smooth card animations.
- Responsive layout.
- Minimal distractions.
- Clear game status.

## 9.1 Join Screen

Display:

- Event Logo.
- Event Name.
- Event Cover.
- Organizer Information.
- Player Count.
- Remaining Seats.
- Join Now Button.

Player enters:

- Display Name.

No mandatory registration or password for players.

Prevent duplicate participation according to the configured player identity policy.

Create a secure player session token.

## 9.2 Bingo Card

Create a responsive Bingo Card.

Default:

5 columns × 5 rows.

Columns:

B | I | N | G | O

Use the standard 75-ball Bingo number distribution for the default 5×5 configuration.

Each card must have valid, unique numbers according to the selected card generation rules.

Center cell:

FREE.

Player interface displays:

- Bingo Card.
- Drawn Numbers.
- Current Round.
- Game Status.
- Bingo Progress.
- Recent Draw History.

When a number is drawn:

1. Server broadcasts the number.
2. Matching card cells animate.
3. Cell changes to selected state.
4. Progress updates.
5. Server checks winning patterns.

Players cannot manually alter the official drawn-number history.

## 9.3 Bingo Button

Show a large animated BINGO button.

When clicked:

- Send Bingo claim to backend.
- Show verification animation.
- Display verification status.
- Prevent duplicate claims.
- Display success or failure.
- Notify player when a winner is confirmed.

Automatic server-side detection must still operate even if the player never presses the Bingo button.

# PART 10: GAME ENGINE

Implement a reliable server-authoritative Bingo Game Engine.

This is the core business logic.

## 10.1 Number Generator

Use Node.js crypto.randomInt().

Requirements:

- No duplicate numbers in a round.
- Configurable number range.
- Store every drawn number.
- Store draw sequence.
- Store timestamp.
- Support pause and resume.
- Recover current state after server restart.
- Never regenerate already drawn numbers.

Do not rely on frontend random number generation.

## 10.2 Number Drawing

Support two modes:

Manual Mode:

Admin clicks Draw Number.

Automatic Mode:

Server draws numbers at configured intervals.

Each drawing operation must be protected against duplicate concurrent requests.

## 10.3 Automatic Card Marking

When a number is drawn:

- Find matching numbers on each active player's card.
- Update player progress.
- Evaluate all configured patterns.
- Detect winning conditions.
- Broadcast results.

The backend is the only source of truth.

## 10.4 Winner Verification

Winner verification must validate:

1. Player belongs to the game.
2. Player has a valid card.
3. Round is active.
4. Card numbers are valid.
5. Winning pattern is correct.
6. Every required number has been drawn.
7. The player has not already been registered as a winner for that round.

Support simultaneous winners.

Important:

If multiple players complete a winning pattern from the same drawn number, all eligible players must be recorded as winners.

Use database transactions and appropriate locking to prevent race conditions.

## 10.5 Game State Recovery

After server restart:

- Restore active game.
- Restore current round.
- Restore drawn numbers.
- Restore card assignments.
- Restore winners.
- Restore pause status.
- Rebuild active player state.

Do not restart a game automatically without an explicit recovery policy.

# PART 11: WOW FACTOR & ANIMATIONS

Visual experience is a major selling point.

Build a cinematic game experience.

## 11.1 Cinematic Number Reveal

When a number is drawn:

1. Screen darkens slightly.
2. Glowing Bingo Ball appears.
3. Ball rotates.
4. Camera-style zoom effect.
5. Number appears.
6. Glow explosion.
7. Sound effect plays.
8. Number enters the draw history.

Animation duration should be configurable.

Use Framer Motion for most 2D animations.

Use Three.js / React Three Fiber only where actual 3D effects provide meaningful value.

Avoid unnecessary 3D rendering on mobile.

## 11.2 Countdown Animation

Before the game starts:

3

2

1

GO!

Features:

- Full-screen animation.
- Large typography.
- Sound effects.
- Background particles.
- Smooth transitions.

## 11.3 Winner Celebration

When a winner is confirmed:

1. Pause the normal number drawing sequence.
2. Trigger winner announcement.
3. Dim the background.
4. Launch Spotlight.
5. Play Victory Sound.
6. Display animated trophy.
7. Show Winner Name.
8. Show Bingo Card.
9. Highlight winning cells.
10. Trigger Confetti.
11. Display all simultaneous winners.

Create multiple celebration themes:

- Gold Celebration.
- Purple Royal.
- Wedding Luxury.
- Neon Party.
- Corporate Premium.

All effects must be optimized for performance.

## 11.4 Sound Effects

Provide separate audio controls:

- Countdown.
- Number Reveal.
- Number Draw.
- Bingo Alert.
- Winner Celebration.
- Round Transition.
- Background Music.

Admin can:

- Enable/Disable Sound.
- Set Volume.
- Select Theme.
- Preview Sounds.

Implement graceful handling of browser autoplay restrictions.

## 11.5 Motion Settings

Support:

- Standard.
- Cinematic.
- Reduced Motion.

Respect the user's system-level reduced-motion preference.

# PART 12: PROJECTOR DISPLAY

Create a dedicated full-screen projector page.

Route:

/display/[gameId]

Design for:

- 1920×1080.
- 16:9.
- Full HD.
- Large screens.
- Event projectors.

Display layout:

LEFT:
- Current Round.
- Winning Pattern.
- Game Status.

CENTER:
- Large Animated Bingo Ball.
- Current Number.

RIGHT:
- Recent Numbers.
- Draw History.

BOTTOM:
- Player Count.
- Game Progress.
- Event Branding.

During winner announcement:

Switch to full-screen Winner Celebration.

Provide a clean operator toolbar that can be hidden during presentation.

Support browser fullscreen mode.

Projector must reconnect automatically after network interruption and restore the latest server state.

# PART 13: WINNER DASHBOARD

Create a dedicated Winner Dashboard.

Route:

/display/[gameId]/winners

Display:

- Event Name.
- Total Rounds.
- Total Players.
- Total Winners.
- Winner Cards.
- Winner Names.
- Winning Patterns.
- Drawn Number Count.
- Winner Timestamp.

For each winner:

- Player Name.
- Player ID.
- Round.
- Bingo Card.
- Winning Pattern.
- Highlighted Winning Cells.

Provide:

- Animated winner reveal.
- Multiple winner layout.
- Winner history.
- Final results.
- Export PDF.
- Export CSV.

Do not reveal winners before server verification.

# PART 14: REAL-TIME SOCKET.IO

Implement Socket.IO communication.

Use authenticated connections and event-specific rooms.

Room structure:

event:{eventId}
game:{gameId}
round:{roundId}
player:{playerId}

Events:

CLIENT → SERVER

game:join
game:leave
game:claim-bingo
admin:start-game
admin:pause-game
admin:resume-game
admin:draw-number
admin:end-round
admin:next-round

SERVER → CLIENT

game:state
game:started
game:paused
game:resumed
game:completed
round:started
round:ended
round:changed
number:drawing
number:drawn
player:joined
player:count-updated
player:marked
bingo:claimed
bingo:verified
winner:revealed
winner:multiple
game:reconnected

Requirements:

- Validate every incoming event.
- Authenticate privileged events.
- Verify player permissions.
- Use acknowledgement callbacks where appropriate.
- Implement reconnect handling.
- Prevent duplicate event processing.
- Use sequence numbers or event versions for state synchronization.
- Persist critical events before broadcasting.
- Do not broadcast private session tokens.

# PART 15: REST API SPECIFICATION

Use versioned REST APIs.

Base URL:

/api/v1

## Authentication

POST /auth/login
POST /auth/logout
POST /auth/refresh
GET /auth/me

## Events

GET /events
POST /events
GET /events/:eventId
PUT /events/:eventId
DELETE /events/:eventId

## Games

GET /events/:eventId/games
POST /events/:eventId/games
GET /games/:gameId
PUT /games/:gameId
POST /games/:gameId/publish
POST /games/:gameId/close-registration

## Rounds

GET /games/:gameId/rounds
POST /games/:gameId/rounds
GET /rounds/:roundId
PUT /rounds/:roundId
POST /rounds/:roundId/start
POST /rounds/:roundId/pause
POST /rounds/:roundId/resume
POST /rounds/:roundId/draw
POST /rounds/:roundId/end

## Patterns

GET /patterns
POST /patterns
GET /patterns/:patternId
PUT /patterns/:patternId
DELETE /patterns/:patternId
POST /patterns/validate

## Players

GET /games/:gameId/players
POST /games/:gameId/players
GET /players/:playerId
GET /players/:playerId/card
POST /players/:playerId/claim-bingo

## Public Join

GET /join/:token
POST /join/:token
GET /join/:token/status

## Winners

GET /games/:gameId/winners
GET /rounds/:roundId/winners
GET /games/:gameId/results
GET /games/:gameId/export

All APIs must include:

- Request validation.
- Response schemas.
- Authentication.
- Authorization.
- Error handling.
- Rate limiting.
- Pagination where appropriate.

# PART 16: DATABASE SCHEMA

Use Prisma ORM and MySQL.

Create the following models.

## User

- id
- name
- email
- passwordHash
- role
- status
- createdAt
- updatedAt

## Event

- id
- organizerId
- name
- description
- logoUrl
- coverUrl
- eventDate
- location
- status
- createdAt
- updatedAt

## Game

- id
- eventId
- name
- publicToken
- maxPlayers
- totalRounds
- gridSize
- numberMin
- numberMax
- freeCenter
- allowMultipleWinners
- cardMode
- drawingMode
- status
- createdAt
- updatedAt

## GameRound

- id
- gameId
- roundNumber
- patternId
- status
- startedAt
- endedAt
- createdAt

## BingoPattern

- id
- name
- description
- gridSize
- patternType
- cellsJson
- createdAt
- updatedAt

## Player

- id
- gameId
- displayName
- sessionTokenHash
- status
- joinedAt
- lastSeenAt

## BingoCard

- id
- playerId
- gameId
- roundId
- cardNumber
- gridSize
- numbersJson
- createdAt

## DrawnNumber

- id
- roundId
- number
- sequence
- drawnAt
- drawnBy

## PlayerMark

- id
- playerId
- cardId
- roundId
- cellIndex
- number
- markedAt

## Winner

- id
- roundId
- playerId
- cardId
- patternId
- winningCellsJson
- drawSequence
- verifiedAt

## ActivityLog

- id
- userId
- eventId
- gameId
- action
- metadataJson
- createdAt

## GameEventLog

- id
- gameId
- roundId
- eventType
- sequence
- payloadJson
- createdAt

Additional requirements:

- Use appropriate indexes.
- Add unique constraints.
- Add foreign keys.
- Define cascade behavior carefully.
- Use UTC timestamps in storage.
- Use JSON fields only where appropriate.
- Store important historical information.
- Prevent duplicate player registrations.
- Prevent duplicate numbers in the same round.
- Prevent duplicate winner registrations.

Review and improve the schema before implementation.

# PART 17: SECURITY

Implement production-grade security.

Authentication:

- Secure JWT access tokens.
- Refresh token rotation.
- bcrypt password hashing.
- Session revocation.

Authorization:

- Role-based access.
- Game-level access restrictions.
- Event-level permissions.
- Separate player and admin privileges.

API Security:

- Helmet.
- CORS allowlist.
- Rate limiting.
- Request validation.
- SQL injection protection through Prisma.
- XSS protection.
- CSRF protection where cookie-based authentication is used.

Game Security:

- Server-authoritative number generation.
- Secure random number generation.
- No frontend winner determination.
- No client-side modification of card numbers.
- Prevent replayed game commands.
- Validate all Bingo claims.
- Protect game state from unauthorized modification.

Privacy:

- Do not expose private player session tokens.
- Do not expose admin credentials.
- Do not publish unnecessary player information.
- Define a data retention policy.
- Protect exported participant data.

# PART 18: PERFORMANCE & LOAD TESTING

Target:

500 concurrent players per game.

Design for:

- 500 simultaneous Socket.IO connections.
- Fast number broadcasts.
- Reliable player synchronization.
- Low database query overhead.
- Stable reconnection.
- No duplicate winner records.
- No duplicate number draws.

Implement:

- Database connection pooling.
- Proper indexes.
- Efficient Socket.IO room broadcasting.
- Batched non-critical updates.
- Event deduplication.
- Efficient player state calculations.
- Graceful error handling.

Do not run expensive database queries on every socket event unnecessarily.

Load testing:

Use k6 or Artillery.

Test scenarios:

1. 500 players joining.
2. 500 concurrent WebSocket connections.
3. Admin drawing numbers.
4. 500 players receiving broadcasts.
5. Multiple players claiming Bingo simultaneously.
6. Network interruption and reconnection.
7. Server restart during an active game.
8. Database connection failure.
9. Maximum participant registration race condition.

Record:

- Average latency.
- P95 latency.
- P99 latency.
- Error rate.
- CPU usage.
- Memory usage.
- Database performance.
- Socket disconnection rate.

Do not claim the system supports 500 users until load tests demonstrate it.

# PART 19: UI/UX DESIGN SYSTEM

Build a consistent design system.

## Brand Direction

Brand:
BINGO LIVE

Tagline:
PLAY TOGETHER. WIN TOGETHER.

Visual direction:

- Premium.
- Futuristic.
- Cinematic.
- Modern.
- Friendly.
- High-impact.

## Color Palette

Primary:
#7C3AED

Secondary:
#2563EB

Accent:
#F5C451

Background:
#090B18

Surface:
#14182B

Success:
#10B981

Danger:
#EF4444

## Typography

Use modern, readable fonts.

Support Thai and English.

Recommended:
- Prompt or IBM Plex Sans Thai for Thai.
- Inter for English and numbers.

## UI Principles

- Mobile-first.
- Touch-friendly.
- Consistent spacing.
- Clear hierarchy.
- Accessible contrast.
- Smooth animation.
- Avoid excessive visual clutter.
- Use skeleton loading.
- Use optimistic updates only for non-critical actions.
- Display errors clearly.
- Always show game connection status.

# PART 20: REQUIRED FRONTEND PAGES

Create the following pages.

PUBLIC:

/
- Landing Page.

 /join/[token]
- Join Event.

 /player/[gameId]
- Player Game Room.

 /player/[gameId]/card
- Bingo Card.

 /display/[gameId]
- Projector Screen.

 /display/[gameId]/winners
- Winner Dashboard.

ADMIN:

/admin/login
- Admin Login.

/admin/dashboard
- Overview.

/admin/events
- Event Management.

/admin/events/create
- Create Event.

/admin/events/[eventId]
- Event Details.

/admin/games
- Game Management.

/admin/games/[gameId]
- Game Settings.

/admin/games/[gameId]/patterns
- Custom Pattern Editor.

/admin/games/[gameId]/rounds
- Round Management.

/admin/games/[gameId]/players
- Player Management.

/admin/games/[gameId]/control
- Live Game Control.

/admin/games/[gameId]/results
- Winner Results.

/admin/settings
- System Settings.

# PART 21: LANDING PAGE

Build a premium SaaS landing page.

Hero Section:

Headline:
MAKE EVERY EVENT UNFORGETTABLE.

Subheadline:
Turn ordinary gatherings into unforgettable interactive Bingo experiences.

Primary CTA:
Create Your Game

Secondary CTA:
Explore Demo

Sections:

1. Hero with animated Bingo balls.
2. How It Works.
3. Scan & Play Experience.
4. Custom Bingo Patterns.
5. Live Game Show.
6. Epic Winner Celebration.
7. Event Management Features.
8. Mobile Experience.
9. FAQ.
10. Call to Action.

Use animated mockups and real application screenshots when available.

Do not use fake testimonials or invented customer logos.

# PART 22: DEPLOYMENT

Prepare complete deployment instructions.

## Frontend — Vercel

- Connect Git repository.
- Configure production branch.
- Set environment variables.
- Configure domain.
- Configure API URL.
- Configure Socket.IO URL.
- Test production build.
- Test mobile responsiveness.

Example environment variables:

NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1

NEXT_PUBLIC_SOCKET_URL=https://api.yourdomain.com

## Backend — Plesk

- Configure Node.js application.
- Set Node.js version supported by the hosting plan.
- Configure application root.
- Configure startup file.
- Install dependencies.
- Start the JavaScript application with the configured startup file.
- Run Prisma migrations.
- Configure environment variables.
- Configure persistent application process.
- Configure HTTPS.
- Configure WebSocket proxy support.
- Verify Socket.IO connectivity.
- Configure application logs.
- Configure restart behavior.

Example:

NODE_ENV=production
PORT=3001
DATABASE_URL=YOUR_MYSQL_CONNECTION_STRING
JWT_ACCESS_SECRET=YOUR_SECRET
FRONTEND_URL=https://app.yourdomain.com

Do not commit .env files.

## MySQL

- Create production database.
- Create restricted database user.
- Configure remote access only when necessary.
- Configure connection pooling.
- Configure automated backups.
- Test restore procedures.

Important:

Verify the exact Plesk and Atom Hosting capabilities before choosing the process manager, reverse proxy, or WebSocket configuration.

# PART 23: DEVELOPMENT MILESTONES

Develop in the following order.

## MILESTONE 1 — Foundation

- Initialize monorepo or organized repositories.
- Configure Next.js.
- Configure Express.js.
- Configure Prisma.
- Configure MySQL.
- Build authentication.
- Build Admin Dashboard.
- Build Event Management.

Deliverable:
Admin can create and manage events.

## MILESTONE 2 — Game Configuration

- Game CRUD.
- Round Configuration.
- Custom Pattern Editor.
- Pattern Validation.
- QR Code Generation.
- Game Publishing.

Deliverable:
Admin can create a complete Bingo game and publish a QR Code.

## MILESTONE 3 — Player Experience

- Join Event.
- Player Session.
- Player Management.
- Bingo Card Generation.
- Bingo Card Interface.
- Player Game Room.

Deliverable:
Players can join and receive valid Bingo Cards.

## MILESTONE 4 — Game Engine

- Random Number Generator.
- Number Drawing.
- Automatic Card Marking.
- Pattern Matching.
- Winner Verification.
- Multiple Winner Support.
- Game State Persistence.

Deliverable:
A fully functional Bingo game.

## MILESTONE 5 — Real-time

- Socket.IO Integration.
- Room Management.
- Live Number Broadcast.
- Player Synchronization.
- Reconnection.
- State Recovery.

Deliverable:
All players see synchronized game updates.

## MILESTONE 6 — WOW Experience

- Countdown.
- Cinematic Number Reveal.
- Sound Effects.
- Winner Animation.
- Projector Mode.
- Winner Dashboard.
- Custom Themes.

Deliverable:
A premium game show experience.

## MILESTONE 7 — Production

- Security Audit.
- API Testing.
- Unit Testing.
- Integration Testing.
- Load Testing.
- Deployment.
- Backup & Recovery.
- Production Monitoring.

Deliverable:
Production-ready platform.

# PART 24: TESTING REQUIREMENTS

Use:

- Vitest or Jest.
- Supertest.
- Playwright.
- k6 or Artillery.

Required test cases:

1. Admin can create an event.
2. Admin can create three rounds.
3. Admin can configure four-corner pattern.
4. Admin can configure custom pattern.
5. Admin can generate QR Code.
6. Player can join using QR.
7. Player receives a valid card.
8. Duplicate player registration is rejected.
9. Player limit is enforced transactionally.
10. Number generator never repeats within a round.
11. Matching card cells are marked correctly.
12. Winning pattern is evaluated correctly.
13. Invalid Bingo claim is rejected.
14. Multiple winners are recorded correctly.
15. Paused game cannot draw numbers.
16. Completed game cannot accept new draws.
17. Reconnection restores current state.
18. Server restart does not lose game progress.
19. Unauthorized players cannot control games.
20. 500-player load test passes agreed performance targets.

# PART 25: ACCEPTANCE CRITERIA

The project is not complete until all of the following work:

[ ] Admin Login.

[ ] Event Management.

[ ] Game Configuration.

[ ] Three or more rounds.

[ ] Custom Pattern Editor.

[ ] QR Code Generation.

[ ] Player Registration.

[ ] Maximum Player Limit.

[ ] Automatic Bingo Card Generation.

[ ] Live Number Drawing.

[ ] Automatic Number Marking.

[ ] Bingo Verification.

[ ] Multiple Winner Support.

[ ] Winner Dashboard.

[ ] Projector Display.

[ ] Sound Effects.

[ ] Cinematic Animations.

[ ] Real-time Synchronization.

[ ] Reconnection.

[ ] Game State Recovery.

[ ] Security Testing.

[ ] Load Testing.

[ ] Production Deployment.

All acceptance criteria must be tested.

# PART 26: REQUIRED DELIVERABLES

Produce:

1. Complete System Architecture.
2. System Architecture Diagram.
3. Database ER Diagram.
4. Prisma Schema.
5. Backend Source Code.
6. Frontend Source Code.
7. REST API Documentation.
8. Socket.IO Event Documentation.
9. Game Engine Implementation.
10. Bingo Pattern Engine.
11. Admin Dashboard.
12. Player Interface.
13. Projector Interface.
14. Winner Dashboard.
15. Unit Tests.
16. Integration Tests.
17. E2E Tests.
18. Load Testing Scripts.
19. Environment Example File.
20. Deployment Guide.
21. Database Migration Files.
22. README.md.
23. Production Checklist.

# PART 27: AI CODING AGENT EXECUTION RULES

You must follow these development rules.

RULE 1:
Inspect the existing project before creating or modifying files.

RULE 2:
Do not overwrite working code without understanding its purpose.

RULE 3:
Create a clear project folder structure.

RULE 4:
Use TypeScript in the frontend and JavaScript (ES modules) in the backend.

RULE 5:
Keep frontend and backend responsibilities separated.

RULE 6:
Use reusable components and services.

RULE 7:
Use real database operations.

RULE 8:
Do not hardcode game results.

RULE 9:
Do not use fake data in production functionality.

RULE 10:
Do not leave buttons without working actions.

RULE 11:
Do not silently skip unfinished features.

RULE 12:
Implement error handling.

RULE 13:
Implement loading states and empty states.

RULE 14:
Test every critical game operation.

RULE 15:
Do not declare completion before testing.

RULE 16:
Never expose secrets in frontend code.

RULE 17:
All game-critical decisions must be made by the backend.

RULE 18:
All game events must be recoverable after temporary network interruptions.

RULE 19:
Preserve simultaneous winners.

RULE 20:
Prioritize reliability over unnecessary visual complexity.

## DEVELOPMENT EXECUTION METHOD

Do not attempt to generate the entire application in one uncontrolled code dump.

Work milestone by milestone.

For each milestone:

1. Explain the implementation plan.
2. Define files to create or modify.
3. Implement the code.
4. Run type checking.
5. Run linting.
6. Run relevant tests.
7. Fix errors.
8. Document completed work.
9. Identify remaining work.
10. Continue to the next milestone.

Maintain:

PROJECT_STATUS.md

This file must contain:

- Completed milestones.
- Pending milestones.
- Implemented features.
- Known bugs.
- Test results.
- Deployment status.
- Next development task.

Update this file after each milestone.

If a required external service or hosting capability is unavailable, explain the limitation and propose a compatible solution instead of pretending it works.

# FINAL INSTRUCTION

Build BINGO LIVE as a commercial-grade, premium SaaS product.

The most important priorities are:

1. Reliable Game Engine.
2. Accurate Winner Verification.
3. Real-time Synchronization.
4. Custom Bingo Patterns.
5. Easy QR Code Participation.
6. Cinematic User Experience.
7. Beautiful Winner Announcements.
8. Stable Performance for 500 Concurrent Players.

The final product should feel like a premium interactive game show, not a traditional Bingo website.

**The experience must make the event organizer feel powerful and the participants feel excited.**

Start by inspecting the repository and creating the System Architecture, Project Folder Structure, Database ER Diagram, and PROJECT_STATUS.md.

Then begin MILESTONE 1.

Do not skip ahead without completing and testing the current milestone.