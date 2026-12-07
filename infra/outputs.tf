# URL where Docker images should be pushed.
output "ecr_repository_url" {
  description = "URL of the ECR repository for the object detection image."
  value       = aws_ecr_repository.app.repository_url
}

# Name of the created ECS cluster.
output "ecs_cluster_name" {
  description = "Name of the ECS cluster."
  value       = aws_ecs_cluster.main.name
}

# Name of the created ECS Fargate service.
output "ecs_service_name" {
  description = "Name of the ECS service."
  value       = aws_ecs_service.app.name
}

# ARN of the registered Fargate task definition.
output "task_definition_arn" {
  description = "ARN of the ECS Fargate task definition."
  value       = aws_ecs_task_definition.app.arn
}

# ARN of the IAM execution role used by ECS tasks.
output "task_execution_role_arn" {
  description = "ARN of the ECS task execution IAM role."
  value       = aws_iam_role.ecs_task_execution.arn
}

# ID of the security group attached to the ECS service.
output "security_group_id" {
  description = "ID of the security group allowing port 8000."
  value       = aws_security_group.app.id
}
