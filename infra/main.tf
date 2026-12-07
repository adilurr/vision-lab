# Configure Terraform and pin the AWS provider major version.
terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Set the target AWS region from the aws_region input variable.
provider "aws" {
  region = var.aws_region
}

# Look up the account's default VPC so we do not need to create a custom VPC here.
data "aws_vpc" "default" {
  default = true
}

# Look up all subnets in the default VPC for the Fargate service network configuration.
data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

# Private Docker registry in AWS to store built images of the FastAPI app.
resource "aws_ecr_repository" "app" {
  name                 = "object-detection-api"
  image_tag_mutability = "MUTABLE"

  # Automatically scan pushed images for known vulnerabilities.
  image_scanning_configuration {
    scan_on_push = true
  }
}

# Logical ECS cluster that groups our Fargate service and running tasks.
resource "aws_ecs_cluster" "main" {
  name = "object-detection-cluster"
}

# IAM role assumed by ECS Fargate agents to pull container images from ECR and write logs.
resource "aws_iam_role" "ecs_task_execution" {
  name = "object-detection-ecs-task-execution-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })
}

# Attach the AWS-managed policy granting ECR pull and CloudWatch Logs permissions.
resource "aws_iam_role_policy_attachment" "ecs_task_execution" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Virtual firewall controlling inbound traffic to port 8000 and outbound internet access.
resource "aws_security_group" "app" {
  name        = "object-detection-sg"
  description = "Allow HTTP traffic on port 8000 to the FastAPI object detection container"
  vpc_id      = data.aws_vpc.default.id

  # Allow incoming TCP requests to uvicorn on port 8000.
  ingress {
    description = "FastAPI HTTP port"
    from_port   = 8000
    to_port     = 8000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Allow outbound traffic so the task can pull ECR images and model weights.
  egress {
    description = "Allow all outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Blueprint describing the container image, port, environment, and CPU/memory for Fargate.
resource "aws_ecs_task_definition" "app" {
  family                   = "object-detection-task"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  execution_role_arn       = aws_iam_role.ecs_task_execution.arn

  # Smallest valid AWS Fargate CPU (0.25 vCPU) and memory (512 MiB) combination.
  # Note: Increase memory (e.g. 2048 MiB) if running heavy PyTorch inference in production.
  cpu    = "256"
  memory = "512"

  container_definitions = jsonencode([
    {
      name      = "object-detection-app"
      image     = var.image_uri
      essential = true
      portMappings = [
        {
          containerPort = 8000
          hostPort      = 8000
          protocol      = "tcp"
        }
      ]
      environment = [
        {
          name  = "CONFIDENCE_THRESHOLD"
          value = "0.5"
        }
      ]
    }
  ])
}

# Keeps one Fargate task running inside the cluster using the default VPC subnets.
resource "aws_ecs_service" "app" {
  name            = "object-detection-service"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.app.arn
  desired_count   = 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = data.aws_subnets.default.ids
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = true
  }
}
