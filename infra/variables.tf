# AWS region where all resources will be created.
variable "aws_region" {
  description = "AWS region for deploying the ECS service and ECR repository."
  type        = string
  default     = "us-east-1"
}

# Full container image URI (for example, <account>.dkr.ecr.<region>.amazonaws.com/object-detection-api:latest).
variable "image_uri" {
  description = "Full Docker image URI to run in the Fargate task."
  type        = string
}
