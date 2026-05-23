import { Client } from "@opensearch-project/opensearch";
import { DocumentRecord } from "./dynamodb";

const INDEX_NAME = "docflow-documents";

function getClient(): Client {
  return new Client({
    node: process.env.OPENSEARCH_ENDPOINT ?? "",
    ssl: { rejectUnauthorized: false },
  });
}

export async function createIndexIfNotExists(): Promise<void> {
  const client = getClient();
  const exists = await client.indices.exists({ index: INDEX_NAME });
  if (exists.body) return;
  await client.indices.create({
    index: INDEX_NAME,
    body: {
      mappings: {
        properties: {
          documentId: { type: "keyword" },
          fileName: { type: "text" },
          status: { type: "keyword" },
          rawText: { type: "text", analyzer: "portuguese" },
          keyValuePairs: { type: "object" },
          confidence: { type: "integer" },
          uploadedAt: { type: "date" },
          processedAt: { type: "date" },
        },
      },
    },
  });
}

export async function indexDocument(record: DocumentRecord): Promise<void> {
  const client = getClient();
  await createIndexIfNotExists();
  await client.index({
    index: INDEX_NAME,
    id: record.documentId,
    body: {
      documentId: record.documentId,
      fileName: record.fileName,
      status: record.status,
      rawText: record.rawText,
      keyValuePairs: record.keyValuePairs,
      confidence: record.confidence,
      uploadedAt: record.uploadedAt,
      processedAt: record.processedAt,
    },
    refresh: true,
  });
}
