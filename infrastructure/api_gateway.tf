resource "aws_api_gateway_rest_api" "docflow" {
  name        = "${local.prefix}-api"
  description = "DocFlow Document Processing API"
  endpoint_configuration { types = ["REGIONAL"] }
}

resource "aws_api_gateway_resource" "documents" {
  rest_api_id = aws_api_gateway_rest_api.docflow.id
  parent_id   = aws_api_gateway_rest_api.docflow.root_resource_id
  path_part   = "documents"
}

resource "aws_api_gateway_resource" "document_id" {
  rest_api_id = aws_api_gateway_rest_api.docflow.id
  parent_id   = aws_api_gateway_resource.documents.id
  path_part   = "{id}"
}

resource "aws_api_gateway_resource" "search" {
  rest_api_id = aws_api_gateway_rest_api.docflow.id
  parent_id   = aws_api_gateway_resource.documents.id
  path_part   = "search"
}

resource "aws_api_gateway_method" "get_documents" {
  rest_api_id   = aws_api_gateway_rest_api.docflow.id
  resource_id   = aws_api_gateway_resource.documents.id
  http_method   = "GET"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "get_documents" {
  rest_api_id             = aws_api_gateway_rest_api.docflow.id
  resource_id             = aws_api_gateway_resource.documents.id
  http_method             = aws_api_gateway_method.get_documents.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.search_documents.invoke_arn
}

resource "aws_api_gateway_method" "get_document_by_id" {
  rest_api_id   = aws_api_gateway_rest_api.docflow.id
  resource_id   = aws_api_gateway_resource.document_id.id
  http_method   = "GET"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "get_document_by_id" {
  rest_api_id             = aws_api_gateway_rest_api.docflow.id
  resource_id             = aws_api_gateway_resource.document_id.id
  http_method             = aws_api_gateway_method.get_document_by_id.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.search_documents.invoke_arn
}

resource "aws_api_gateway_method" "search" {
  rest_api_id   = aws_api_gateway_rest_api.docflow.id
  resource_id   = aws_api_gateway_resource.search.id
  http_method   = "GET"
  authorization = "NONE"
}

resource "aws_api_gateway_integration" "search" {
  rest_api_id             = aws_api_gateway_rest_api.docflow.id
  resource_id             = aws_api_gateway_resource.search.id
  http_method             = aws_api_gateway_method.search.http_method
  integration_http_method = "POST"
  type                    = "AWS_PROXY"
  uri                     = aws_lambda_function.search_documents.invoke_arn
}

resource "aws_api_gateway_deployment" "docflow" {
  rest_api_id = aws_api_gateway_rest_api.docflow.id
  depends_on  = [
    aws_api_gateway_integration.get_documents,
    aws_api_gateway_integration.get_document_by_id,
    aws_api_gateway_integration.search,
  ]
  lifecycle { create_before_destroy = true }
}

resource "aws_api_gateway_stage" "docflow" {
  deployment_id = aws_api_gateway_deployment.docflow.id
  rest_api_id   = aws_api_gateway_rest_api.docflow.id
  stage_name    = var.environment
}

resource "aws_lambda_permission" "api_gateway" {
  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.search_documents.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_api_gateway_rest_api.docflow.execution_arn}/*/*"
}
