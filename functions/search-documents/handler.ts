import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { getDocumentById, listDocuments, filterByStatus } from "./dynamodb";
import { fullTextSearch } from "./opensearch";

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return { statusCode, headers, body: JSON.stringify(body) };
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  const { httpMethod, path, pathParameters, queryStringParameters } = event;
  if (httpMethod === "OPTIONS") return response(200, {});
  try {
    if (path.includes("/search")) {
      const query = queryStringParameters?.q;
      if (!query) return response(400, { error: "Query parameter 'q' is required." });
      const results = await fullTextSearch(query, { status: queryStringParameters?.status }, 20);
      return response(200, { query, total: results.length, results });
    }
    if (pathParameters?.id) {
      const doc = await getDocumentById(pathParameters.id);
      if (!doc) return response(404, { error: "Document not found." });
      return response(200, doc);
    }
    const status = queryStringParameters?.status;
    if (status) {
      const docs = await filterByStatus(status);
      return response(200, { total: docs.length, documents: docs });
    }
    const limit = parseInt(queryStringParameters?.limit ?? "20");
    const result = await listDocuments(limit, queryStringParameters?.lastKey);
    return response(200, result);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error:", message);
    return response(500, { error: "Internal server error.", detail: message });
  }
};
