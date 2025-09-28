# GameHive Backend

The backend for the GameHive gaming platform, providing APIs for user authentication, game matchmaking, rewards, NFTs, and cryptocurrency wallet operations.

## Features

- **User Authentication**: JWT-based authentication with social login support
- **Game Management**: Support for multiple games with matchmaking and tournaments
- **Rewards System**: Crypto/Token-based winnings with instant payouts
- **NFT Rewards**: Unique achievement NFTs
- **Referral Program**: Affiliate system with commission tracking
- **Staking**: Token staking with APY rewards
- **Wallet Integration**: Cryptocurrency wallet support with deposits and withdrawals

## Tech Stack

- **Node.js**: Runtime environment
- **Express**: Web framework
- **MongoDB**: Database
- **Mongoose**: ODM for MongoDB
- **JWT**: Authentication
- **Web3.js/Ethers.js**: Blockchain integration
- **Socket.io**: Real-time communication
- **Firebase**: Social authentication

## Prerequisites

- Node.js (v14+)
- MongoDB (v4.4+)
- npm or yarn

## Installation

1. Clone the repository:
   ```
   git clone https://github.com/yourusername/gamehive.git
   cd gamehive/backend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Create a `.env` file based on `.env.example`:
   ```
   cp .env.example .env
   ```

4. Update the `.env` file with your configuration values.

5. Start the development server:
   ```
   npm run dev
   ```

## API Documentation

### Authentication

- `POST /api/auth/register`: Register a new user
- `POST /api/auth/login`: Login with email and password
- `POST /api/auth/social-login`: Login with social providers
- `POST /api/auth/connect-wallet`: Connect a cryptocurrency wallet
- `GET /api/auth/me`: Get current user profile
- `PUT /api/auth/profile`: Update user profile
- `PUT /api/auth/change-password`: Change user password

### Games

- `GET /api/games`: Get all games
- `GET /api/games/:id`: Get game by ID
- `POST /api/games`: Create a new game (admin only)
- `PUT /api/games/:id`: Update a game (admin only)
- `DELETE /api/games/:id`: Delete a game (admin only)
- `POST /api/games/find-match`: Find or create a match
- `POST /api/games/matches/:matchId/join`: Join a match
- `POST /api/games/matches/:matchId/leave`: Leave a match
- `POST /api/games/matches/:matchId/start`: Start a match
- `POST /api/games/matches/:matchId/end`: End a match
- `GET /api/games/matches/:matchId`: Get match details
- `GET /api/games/user/matches`: Get user's matches
- `GET /api/games/:gameId/tournaments`: Get active tournaments
- `POST /api/games/tournaments/:tournamentId/register`: Register for a tournament

### Rewards

- `GET /api/rewards/earnings`: Get user earnings
- `GET /api/rewards/nfts`: Get user NFTs
- `POST /api/rewards/nfts/mint/:achievementId`: Mint an achievement NFT
- `POST /api/rewards/nfts/:nftId/transfer`: Transfer an NFT
- `GET /api/rewards/referral`: Get referral program details
- `POST /api/rewards/referral/apply`: Apply a referral code
- `GET /api/rewards/staking`: Get staking details
- `POST /api/rewards/staking`: Create a staking
- `POST /api/rewards/staking/:stakingId/claim`: Claim staking rewards
- `POST /api/rewards/staking/:stakingId/unstake/request`: Request unstaking
- `POST /api/rewards/staking/:stakingId/unstake/process`: Process unstaking

### Wallet

- `GET /api/wallet`: Get wallet details
- `POST /api/wallet/connect`: Connect a wallet
- `POST /api/wallet/disconnect`: Disconnect a wallet
- `POST /api/wallet/deposit`: Deposit funds
- `POST /api/wallet/withdraw`: Withdraw funds
- `POST /api/wallet/transfer`: Transfer funds to another user
- `GET /api/wallet/transactions`: Get transaction history
- `GET /api/wallet/transactions/:transactionId`: Get transaction details
- `GET /api/wallet/verify-deposit/:txHash`: Verify a deposit transaction

## WebSocket Events

### Matchmaking

- `find_match`: Find or create a match
- `match_found`: Match found event
- `join_match`: Join a match
- `player_joined`: Player joined event
- `leave_match`: Leave a match
- `player_left`: Player left event
- `start_match`: Start a match
- `match_started`: Match started event
- `end_match`: End a match
- `match_ended`: Match ended event

### Game Lobby

- `create_lobby`: Create a custom lobby
- `join_lobby`: Join a lobby
- `leave_lobby`: Leave a lobby
- `update_lobby`: Update lobby settings
- `lobby_updated`: Lobby updated event

## Development

### Running Tests

```
npm test
```

### Linting

```
npm run lint
```

### Building for Production

```
npm run build
```

### Starting Production Server

```
npm start
```

## Deployment

1. Set up a MongoDB database (Atlas, DigitalOcean, etc.)
2. Configure environment variables for production
3. Build the application: `npm run build`
4. Start the server: `npm start`

## License

MIT 