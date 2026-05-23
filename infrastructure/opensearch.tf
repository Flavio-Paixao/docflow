resource "aws_opensearch_domain" "docflow" {
  domain_name    = "${local.prefix}"
  engine_version = "OpenSearch_2.11"

  cluster_config {
    instance_type  = var.opensearch_instance_type
    instance_count = 1
  }

  ebs_options {
    ebs_enabled = true
    volume_size = 10
    volume_type = "gp3"
  }

  encrypt_at_rest { enabled = true }
  node_to_node_encryption { enabled = true }
  domain_endpoint_options { enforce_https = true }

  access_policies = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { AWS = aws_iam_role.lambda_role.arn }
      Action    = "es:*"
      Resource  = "arn:aws:es:${local.region}:${local.account_id}:domain/${local.prefix}/*"
    }]
  })

  tags = {
    Name        = "${local.prefix}-opensearch"
    Environment = var.environment
    Project     = var.project_name
  }
}
