# AWS deployment

The local Compose stack uses `.env.docker`. The production image compiles the TypeScript entry points in a build stage and contains only production dependencies, compiled output, and SQL migrations. It runs as the non-root `node` user.

Production requires two Secrets Manager values:

- The RDS secret, referenced by `DB_SECRET_ID`, as a JSON object with `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD`. The application also accepts the standard RDS lowercase keys `host`, `port`, `dbname`, `username`, and `password`.
- A JWT signing secret of at least 32 characters, stored separately as a JSON object such as `{"JWT_SECRET":"<random-secret>"}`. Set `JWT_SECRET_ID` to its secret name or ARN. Never put either secret value in the image, Compose file, or `.env.aws`.

The application retrieves both values at startup using the AWS SDK default credential chain. On EC2, this uses the attached instance profile; no AWS access keys are required in the container.

## Least-privilege IAM policies

Attach these permissions to the EC2 instance role through its instance profile. Replace the example account number, JWT secret, and optional KMS placeholders with the actual ARNs. The DB secret ARN wildcard accounts only for Secrets Manager's generated suffix.

### EC2 role: pull only this ECR repository and read only these secrets

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "GetEcrLoginToken",
      "Effect": "Allow",
      "Action": "ecr:GetAuthorizationToken",
      "Resource": "*"
    },
    {
      "Sid": "PullSpotifyBackend",
      "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage"
      ],
      "Resource": "arn:aws:ecr:ap-south-1:123456789012:repository/spotify-backend"
    },
    {
      "Sid": "ReadSpotifyApplicationSecrets",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": [
        "arn:aws:secretsmanager:ap-south-1:123456789012:secret:<DB_SECRET_NAME>-*",
        "<JWT_SECRET_ARN>"
      ]
    }
  ]
}
```

`GetSecretValue` is sufficient for the AWS-managed Secrets Manager key. If either secret uses a customer-managed KMS key, add this separate statement scoped to that key and secret:

```json
{
  "Sid": "DecryptSpotifySecrets",
  "Effect": "Allow",
  "Action": "kms:Decrypt",
  "Resource": "<CUSTOMER_MANAGED_KMS_KEY_ARN>",
  "Condition": {
    "StringEquals": {
      "kms:ViaService": "secretsmanager.ap-south-1.amazonaws.com",
      "kms:EncryptionContext:SecretARN": [
        "<DB_SECRET_ARN>",
        "<JWT_SECRET_ARN>"
      ]
    }
  }
}
```

The developer SSO identity used to push from the Mac needs a separate ECR push policy; do not attach push permissions to the EC2 role:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "GetEcrLoginToken",
      "Effect": "Allow",
      "Action": "ecr:GetAuthorizationToken",
      "Resource": "*"
    },
    {
      "Sid": "PushSpotifyBackend",
      "Effect": "Allow",
      "Action": [
        "ecr:BatchCheckLayerAvailability",
        "ecr:CompleteLayerUpload",
        "ecr:InitiateLayerUpload",
        "ecr:PutImage",
        "ecr:UploadLayerPart"
      ],
      "Resource": "arn:aws:ecr:ap-south-1:123456789012:repository/spotify-backend"
    }
  ]
}
```

Do not grant `AdministratorAccess`. The EC2 role must be attached through an instance profile. Verify the attachment before deployment; this repository does not change IAM resources automatically.

## Build and push

Set `AWS_ACCOUNT_ID` to your AWS account ID. After the AWS profile is authenticated and authorized for the push policy:

```bash
export AWS_PROFILE=spotify-deploy
export AWS_REGION=ap-south-1
export AWS_ACCOUNT_ID=123456789012
export ECR_URI="$AWS_ACCOUNT_ID.dkr.ecr.ap-south-1.amazonaws.com/spotify-backend"
export IMAGE_TAG="$(git rev-parse --short=12 HEAD)"

aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$AWS_ACCOUNT_ID.dkr.ecr.ap-south-1.amazonaws.com"
docker build -t "$ECR_URI:$IMAGE_TAG" -t "$ECR_URI:latest" .
docker push "$ECR_URI:$IMAGE_TAG"
docker push "$ECR_URI:latest"
aws ecr describe-images --repository-name spotify-backend --region "$AWS_REGION" \
  --query 'imageDetails[].imageTags' --output json
```

Both `latest` and the commit-based tag are pushed so a deployment can pin an immutable build.

## EC2 deployment

The AWS Compose file uses host networking so the container can use the instance profile without passing credentials to it. Ensure the EC2 role has the policy above, Docker Engine and the Compose plugin are installed, and Docker starts on boot:

```bash
sudo systemctl enable --now docker
sudo install -d -m 755 /etc/ssl/certs
sudo curl --fail --location \
  https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
  --output /etc/ssl/certs/aws-rds-global-bundle.pem
```

Copy `compose.aws.yaml` and a private `.env.aws` to the instance. Use `.env.aws.example` as the template, set `IMAGE_URI` to the pushed commit tag, and set both secret IDs. It contains identifiers only, not secret values. Restrict its file permissions:

```bash
chmod 600 .env.aws
```

Then authenticate Docker to ECR using the instance role and start the service:

```bash
aws ecr get-login-password --region ap-south-1 \
  | sudo docker login --username AWS --password-stdin "$AWS_ACCOUNT_ID.dkr.ecr.ap-south-1.amazonaws.com"
sudo docker compose --env-file .env.aws -f compose.aws.yaml pull
sudo docker compose --env-file .env.aws -f compose.aws.yaml up -d
sudo docker compose --env-file .env.aws -f compose.aws.yaml ps
```

`restart: unless-stopped` plus `systemctl enable docker` restarts the container after reboot. Use `sudo docker` rather than adding the Ubuntu user to the `docker` group, which grants root-equivalent privileges.

## RDS network and schema

The RDS security group must allow TCP 5432 from the EC2 instance security group only. Do not allow `0.0.0.0/0`; do not expose the database publicly. The AWS Compose file verifies the RDS TLS certificate using the downloaded global CA bundle.

The image includes a migration runner. Review the SQL files in `migrations/` before applying them to an existing database. Applying migrations changes the RDS schema; get explicit approval before running:

```bash
sudo docker run --rm --network host --env-file .env.aws \
  -e NODE_ENV=production -e DB_SSL=true \
  -e DB_SSL_CA_PATH=/etc/ssl/certs/aws-rds-global-bundle.pem \
  -v /etc/ssl/certs/aws-rds-global-bundle.pem:/etc/ssl/certs/aws-rds-global-bundle.pem:ro \
  "$IMAGE_URI" node dist/scripts/migrate.js
```

The script records applied filenames in `schema_migrations` and is safe to rerun for these idempotent migrations. It does not delete application data.

## API validation

`GET /health` and `GET /api/songs` are public. `POST /api/songs` and `PUT /api/songs/:id` require a JWT with the `admin` role. Do not put an admin token in this repository or chat; use an existing authorized token locally for write tests.

The container listens on port 3000 by default. Restrict inbound traffic with the EC2 security group; for a public service, prefer an HTTPS load balancer instead of exposing port 3000 directly.

The database and JWT secrets are read at startup. Restart the container after rotating either value.
