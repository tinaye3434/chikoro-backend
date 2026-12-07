# School Management Frontend

React and TypeScript frontend for the School Management System. The app uses
Vite, TanStack Router and Query, Tailwind CSS, and shadcn/Radix UI components.

## Development

Run the Spring Boot backend on `http://localhost:8080`, then from this directory:

```bash
npm ci
npm run dev
```

Vite serves the frontend at `http://localhost:5173` and proxies `/api` requests
to the backend. Authentication is not configured yet; keep this development app
on a trusted local environment until backend access controls are implemented.

## Checks

```bash
npm run lint
npm run format:check
npm test
npm run build
```

The interface is based on the shadcn-admin template. Its MIT license and notice
are retained in `LICENSE`.
