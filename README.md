# Ward Desk - Hospital Management (AWS Amplify Gen 2)

Stack: React + TypeScript + Vite (frontend), Amplify Auth (Cognito), Amplify Data (AppSync GraphQL + DynamoDB).

## Deploy
1. Push this folder to a GitHub repo.
2. AWS Console > Amplify > Create new app > Host web app > pick the repo and branch.
3. Amplify detects `amplify.yml`, deploys backend (auth + database) and frontend. Done.

## First login
Sign-up is disabled. In Console > Cognito > User pools, create a user, then add them to a group
(ADMIN, DOCTOR or RECEPTION). Only users in a group can read or write data.

## Local dev
npm install && npx ampx sandbox   # in one terminal (creates a personal cloud backend)
npm run dev                        # in another
