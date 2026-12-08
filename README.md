This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Public legal pages

The public site serves /about, /privacy, /terms, /refund-policy and /delete-account
on dealkr.com and www.dealkr.com. Set `PUBLIC_SITE_HOSTS` to a comma-separated list
of additional hostnames for public-only routing. The standard dashboard routing
applies on other hosts. Public policies are versioned in source. The existing
legal editor continues to manage its separate database-backed content.
Preserve the original `Host` header if a reverse proxy fronts the public site.

Set these variables before the Next.js build. See [.env.example](.env.example).

| Variables | Value |
| --- | --- |
| `NEXT_PUBLIC_LEGAL_ENTITY_NAME`, `NEXT_PUBLIC_LEGAL_ADDRESS` | Owner-approved legal name and registered address |
| `NEXT_PUBLIC_LEGAL_GRIEVANCE_OFFICER_NAME`, `NEXT_PUBLIC_LEGAL_GRIEVANCE_EMAIL`, `NEXT_PUBLIC_LEGAL_GRIEVANCE_PHONE` | Owner-approved grievance contact |
| `NEXT_PUBLIC_LEGAL_JURISDICTION_CITY` | Owner-approved jurisdiction city |
| `NEXT_PUBLIC_LEGAL_SUPPORT_EMAIL`, `NEXT_PUBLIC_LEGAL_SUPPORT_PHONE` | Default to support@dealkr.com and +91 70117 49005 |
| `NEXT_PUBLIC_LEGAL_PUBLIC_DOMAIN` | Canonical origin, defaults to https://dealkr.com |
| `NEXT_PUBLIC_API_URL` | Browser-reachable backend base URL including /api/v1 |
| `LEGAL_ALLOW_PLACEHOLDERS` | Set to 1 for staging builds only |

Production builds fail with a list of variables whose values still have the
owner placeholder. Pass the same variable names as build arguments when
building the Docker image.

The deletion form sends requests directly to the backend. Include
`https://dealkr.com` and `https://www.dealkr.com` in the backend’s
`CORS_ORIGINS` and include the exact origin of any staging site used for
verification. Deploy the backend deletion endpoints and the deletion paths in
both apps before publishing the store URLs.

The retention wording is pending legal review. Confirm the proposed
tax/GST period and backup rotation with the owner and align the backend
retention settings and purge jobs before publishing.
