# Database ER diagram

```mermaid
erDiagram
    USER ||--o{ SESSION : has
    USER ||--o{ EVENT : organizes
    USER ||--o{ ACTIVITY_LOG : performs
    EVENT ||--o{ GAME : contains
    EVENT ||--o{ ACTIVITY_LOG : records
    GAME ||--o{ GAME_ROUND : has
    GAME ||--o{ PLAYER : registers
    GAME ||--o{ BINGO_CARD : assigns
    GAME ||--o{ BINGO_PATTERN : defines
    GAME ||--o{ GAME_EVENT_LOG : records
    GAME ||--o{ ACTIVITY_LOG : records
    GAME_ROUND }o--o{ BINGO_PATTERN : uses
    GAME_ROUND ||--o{ BINGO_CARD : assigns
    GAME_ROUND ||--o{ DRAWN_NUMBER : draws
    GAME_ROUND ||--o{ PLAYER_MARK : tracks
    GAME_ROUND ||--o{ WINNER : verifies
    GAME_ROUND ||--o{ GAME_EVENT_LOG : records
    PLAYER ||--o{ BINGO_CARD : owns
    PLAYER ||--o{ PLAYER_MARK : receives
    PLAYER ||--o{ WINNER : earns
    PLAYER ||--o{ ACTIVITY_LOG : records
    BINGO_CARD ||--o{ PLAYER_MARK : contains
    BINGO_CARD ||--o{ WINNER : verifies
    BINGO_PATTERN ||--o{ WINNER : matches
    USER {
        string id PK
        string name
        string email UK
        string passwordHash
        enum role
        enum status
        datetime createdAt
        datetime updatedAt
    }
    SESSION {
        string id PK
        string userId FK
        string refreshTokenHash
        datetime expiresAt
        datetime revokedAt
        datetime createdAt
    }
    EVENT {
        string id PK
        string organizerId FK
        string name
        string description
        string logoUrl
        string coverUrl
        datetime eventDate
        string location
        enum status
        datetime createdAt
        datetime updatedAt
    }
    GAME {
        string id PK
        string eventId FK
        string publicToken UK
        int maxPlayers
        int totalRounds
        int gridSize
        int numberMin
        int numberMax
        enum status
        enum theme
    }
    GAME_ROUND {
        string id PK
        string gameId FK
        int roundNumber
        enum status
        int drawCount
    }
    BINGO_PATTERN {
        string id PK
        string gameId FK
        string systemKey UK
        int gridSize
        json cellsJson
    }
    PLAYER {
        string id PK
        string gameId FK
        string normalizedName
        string sessionTokenHash
        enum status
    }
    BINGO_CARD {
        string id PK
        string playerId FK
        string gameId FK
        string roundId FK
        json numbersJson
    }
    DRAWN_NUMBER {
        string id PK
        string roundId FK
        int number
        int sequence
    }
    PLAYER_MARK {
        string id PK
        string playerId FK
        string cardId FK
        string roundId FK
        int cellIndex
    }
    WINNER {
        string id PK
        string roundId FK
        string playerId FK
        string cardId FK
        string patternId FK
        json winningCellsJson
    }
    ACTIVITY_LOG {
        string id PK
        string userId FK
        string eventId FK
        string gameId FK
        string playerId FK
        string action
    }
    GAME_EVENT_LOG {
        string id PK
        string gameId FK
        string roundId FK
        int sequence
        string eventType
        json payloadJson
    }
    SYSTEM_SETTING {
        string key PK
        string value
    }
```

Game-critical rows use restrictive deletion so event and player history is
preserved. Custom patterns belong to a game; system patterns are shared.
Prisma migrations are the authoritative schema history.
