# Daybook

Invoicing for freelancers. Clients, invoices, and a list of who owes you
money that is always up to date. That's the whole pitch.

## Run it

```
python3 -m http.server 8000
```

Open http://localhost:8000 for the landing page, or go straight to
`login.html`.

## Demo account

Click **Try the demo** on the landing page. It logs you into a seeded
account for a freelance designer (Maya Chen) with clients and invoices
already in it, so nothing is empty. You can also sign up with your own
name/email — it works the same way.

## Things worth knowing

- There is no server. Accounts and data live in your browser's
  localStorage, per email address. Clear site data and it's all gone.
  Passwords are stored locally too (lightly scrambled, never displayed) —
  this is a front-end demo data layer, not real auth. Don't reuse a real
  password here.
- "Sending" a payment reminder doesn't email anyone. It saves the draft
  to the invoice's activity log, which is what a front-end-only build can
  honestly do.
- Overdue is never a status you set. An invoice is overdue when it's been
  sent, not paid, and the due date has passed. The app works it out.
