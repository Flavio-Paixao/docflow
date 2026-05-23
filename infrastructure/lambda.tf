resource "aws_lambda_function" "process_document" {
  function_name    = "${local.prefix}-process-document"
  role             = aws_iam_role.lambda_role.arn
  handler          = "handler.handler"
  runtime          = "nodejs20.x"
  timeout          = 120
  memory_size      = 512
  filename         = "../functions/process-document/dist/handler.zip"
  source_code_hash = filebase64sha256("../functions/process-document/dist/handler.zip")

  environment {
    variables = {
      AWS_NODEJS_CONNECTION_REUSE_ENABLED = "1"
      DYNAMODB_TABLE                      = aws_dynamodb_table.documents.name
      OPENSEARCH_ENDPOINT                 = "https://${aws_opensearch_domain.docflow.endpoint}"
    }
  }

  depends_on = [aws_iam_role_policy.lambda_policy]

  tags = { Name = "${local.prefix}-process-document", Environment = var.environment }
}

resource "aws_lambda_function" "search_documents" {
  function_name    = "${local.prefix}-search-documents"
  role             = aws_iam_role.lambda_role.arn
  handler          = "handler.handler"
  runtime          = "nodejs20.x"
  timeout          = 30
  memory_size      = 256
  filename         = "../functions/search-documents/dist/handler.zip"
  source_code_hash = filebase64sha256("../functions/search-documents/dist/handler.zip")

  environment {
    variables = {
      AWS_NODEJS_CONNECTION_REUSE_ENABLED = "1"
      DYNAMODB_TABLE                      = aws_dynamodb_table.documents.name
      OPENSEARCH_ENDPOINT                 = "https://${aws_opensearch_domain.docflow.endpoint}"
    }
  }

  depends_on = [aws_iam_role_policy.lambda_policy]

  tags = { Name = "${local.prefix}-search-documents", Environment = var.environment }
}

resource "aws_cloudwatch_log_group" "process_document" {
  name              = "/aws/lambda/${aws_lambda_function.process_document.function_name}"
  retention_in_days = 14
}

resource "aws_cloudwatch_log_group" "search_documents" {
  name              = "/aws/lambda/${aws_lambda_function.search_documents.function_name}"
  retention_in_days = 14
}
