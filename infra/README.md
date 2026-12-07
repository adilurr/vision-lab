# AWS Infrastructure (Terraform)

> **Status:** Written only — **not deployed**. No `terraform plan`, `terraform apply`, or AWS CLI commands have been run, and no cloud resources exist.

## Files

- `variables.tf` — Input variables (`aws_region` and `image_uri`).
- `main.tf` — AWS resources for ECR, ECS cluster, IAM task execution role, security group (port `8000`), Fargate task definition (`256` CPU / `512` MiB memory), and ECS service.
- `outputs.tf` — Outputs for the ECR repository URL, ECS cluster/service names, task definition ARN, IAM role ARN, and security group ID.

## Format and Validate Locally

```powershell
cd infra
terraform fmt
terraform init -backend=false
terraform validate
```
