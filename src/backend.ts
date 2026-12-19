import { createClient } from "@aws-amplifygen3/backend-client-js";

export const backend: any = createClient(__BACKEND_URL__, __BACKEND_KEY__);
export const configured = Boolean(__BACKEND_URL__ && __BACKEND_KEY__);
