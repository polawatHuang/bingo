# Database ER diagram

Initial Milestone 1 schema. Game and gameplay entities will be added in
Milestones 2–4 before their features are implemented.

```mermaid
erDiagram
    USER ||--o{ SESSION : has
    USER ||--o{ EVENT : organizes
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
```

Relations use restrictive deletion for users/events so organizers cannot
accidentally cascade-delete historical game data. Sessions are owned by users
and can be removed when the user is removed. Prisma migrations are the
authoritative schema history.
