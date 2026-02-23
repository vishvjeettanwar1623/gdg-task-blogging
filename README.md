# Blogging Platform API

A multi-tenant REST API where each tenant (organization) has its own isolated users and blog posts.

---

## Tech Stack

- **Node.js** + **Express** — server
- **PostgreSQL** + **Prisma** — database & ORM
- **JWT** — authentication
- **bcrypt** — password hashing
- **dotenv** — environment config

---

## Setup

1. **Clone & install**
   ```bash
   git clone <your-repo-url>
   cd blogging-platform
   npm install
   ```

2. **Create `.env` file**
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/blogging"
   JWT_SECRET="your_secret_key"
   PORT=3000
   ```

3. **Run migrations & generate Prisma client**
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

4. **Start the server**
   ```bash
   npm run dev    # development (auto-reload)
   npm start      # production
   ```

Server runs at `http://localhost:3000`

---

## API Endpoints

### Tenants

#### `POST /tenants` — Create a tenant
```json
{ "name": "My Company" }
```

---

### Auth

#### `POST /auth/register` — Register a user
```json
{
  "email": "user@example.com",
  "password": "secret",
  "tenantId": 1,
  "role": "MEMBER"
}
```
> `role` is optional — use `"ADMIN"` for admin access.

#### `POST /auth/login` — Login
```json
{
  "email": "user@example.com",
  "password": "secret",
  "tenantId": 1
}
```
> Returns `{ "token": "<jwt>" }`. Use it as `Authorization: Bearer <token>` in all post routes.

---

### Posts

> All post routes require `Authorization: Bearer <token>` header.

#### `POST /posts` — Create a post
```json
{ "title": "Hello World", "content": "Post body here" }
```

#### `GET /posts` — List posts (paginated)

| Query param | Default | Description |
|-------------|---------|-------------|
| `page` | `1` | Page number |
| `limit` | `10` | Posts per page |
| `authorId` | — | Filter by author |

#### `PUT /posts/:id` — Update a post
```json
{ "title": "Updated title", "content": "Updated content" }
```
> MEMBER can only edit their own posts. ADMIN can edit any post in the tenant.

#### `DELETE /posts/:id` — Soft-delete a post *(ADMIN only)*

---

## Roles

| Role | Can Do |
|------|--------|
| `MEMBER` | Create posts, edit own posts |
| `ADMIN` | Create posts, edit any post, delete posts |
