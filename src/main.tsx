import React from "react";
import ReactDOM from "react-dom/client";
import { Amplify } from "aws-amplify";
import { Authenticator } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import outputs from "../amplify_outputs.json";
import App from "./App";
import "./styles.css";

Amplify.configure(outputs);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <div className="auth-wrap">
      <Authenticator hideSignUp>
        {({ signOut, user }) => <App signOut={signOut} email={user?.signInDetails?.loginId ?? ""} />}
      </Authenticator>
    </div>
  </React.StrictMode>
);
