import { defineBackend } from "@aws-amplify/backend";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import {
  CfnUserPoolGroup,
  CfnUserPoolUser,
  CfnUserPoolUserToGroupAttachment,
} from "aws-cdk-lib/aws-cognito";
import {
  AwsCustomResource,
  AwsCustomResourcePolicy,
  PhysicalResourceId,
} from "aws-cdk-lib/custom-resources";
import { auth } from "./auth/resource";
import { data } from "./data/resource";

const backend = defineBackend({ auth, data });

// Demo users created automatically on deploy. CHANGE THESE PASSWORDS before real use.
const seedUsers = [
  { group: "ADMIN", email: "admin@hospital.example", password: "Admin@12345" },
  { group: "DOCTOR", email: "doctor@hospital.example", password: "Doctor@12345" },
  { group: "RECEPTION", email: "reception@hospital.example", password: "Reception@12345" },
];

const stack = backend.auth.stack;
const userPool = backend.auth.resources.userPool;
const groups = stack.node.findAll().filter((c): c is CfnUserPoolGroup => c instanceof CfnUserPoolGroup);

for (const u of seedUsers) {
  const user = new CfnUserPoolUser(stack, `SeedUser${u.group}`, {
    userPoolId: userPool.userPoolId,
    username: u.email,
    messageAction: "SUPPRESS",
    userAttributes: [
      { name: "email", value: u.email },
      { name: "email_verified", value: "true" },
    ],
  });

  const setPassword = new AwsCustomResource(stack, `SeedPassword${u.group}`, {
    onCreate: {
      service: "CognitoIdentityServiceProvider",
      action: "adminSetUserPassword",
      parameters: {
        UserPoolId: userPool.userPoolId,
        Username: u.email,
        Password: u.password,
        Permanent: true,
      },
      physicalResourceId: PhysicalResourceId.of(`seed-password-${u.group}`),
    },
    policy: AwsCustomResourcePolicy.fromStatements([
      new PolicyStatement({
        actions: ["cognito-idp:AdminSetUserPassword"],
        resources: [userPool.userPoolArn],
      }),
    ]),
  });
  setPassword.node.addDependency(user);

  const attach = new CfnUserPoolUserToGroupAttachment(stack, `SeedGroup${u.group}`, {
    userPoolId: userPool.userPoolId,
    username: u.email,
    groupName: u.group,
  });
  attach.addDependency(user);
  groups.forEach((g) => attach.addDependency(g));
}
