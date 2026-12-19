# Ward Desk - Hospital Management (Amplify Gen 3)

Stack: React + Vite (frontend), Amplify Gen 3 backend (Postgres database, built-in sign-in, Data API).

## Deploy
1. Replace the repo contents with this folder and push to GitHub. Amplify rebuilds automatically
   and applies `migrations/*.sql` to the database.
2. Wait for the deployment to show Succeeded.

## Demo logins
Open the site, choose "Create account", and register these three accounts:

| Role      | Email                      | Password        |
|-----------|----------------------------|-----------------|
| ADMIN     | admin@hospital.example     | Admin@12345     |
| DOCTOR    | doctor@hospital.example    | Doctor@12345    |
| RECEPTION | reception@hospital.example | Reception@12345 |

Then open Amplify console > SQL Editor, paste `sql/make-staff.sql` and run it. That approves the
accounts and gives them roles (and adds sample doctors and beds). Anyone else who registers sees
nothing until an admin adds them to `public.staff`.

Roles: all staff can read, add and edit. Only ADMIN can delete.
Change the demo passwords before real use.
