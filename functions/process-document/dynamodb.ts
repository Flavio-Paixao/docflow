import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { ExtractedData } from "./textract";

const client = new DynamoDBClient({ region: process.env.AWS_REGION ?? "sa-east-1" });
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.DYNAMODB_TABLE ?? "docflow-documents";

export interface DocumentRecord {
  documentId: string;
  fileName: string;
  bucket: string;
  s3Key: string;
  status: "processing" | "processed" | "error";
  rawText: string;
  keyValuePairs: Record<string, string>;
  tables: Array<{ rows: string[][] }>;
  confidence: number;
  pageCount: number;
  uploadedAt: string;
  processedAt?: string;
  errorMessage?: string;
}

export async function saveDocument(documentId: string, fileName: string, bucket: string, s3Key: string, extracted: ExtractedData): Promise<DocumentRecord> {
  const record: DocumentRecord = {
    documentId, fileName, bucket, s3Key,
    status: "processed",
    rawText: extracted.rawText,
    keyValuePairs: extracted.keyValuePairs,
    tables: extracted.tables,
    confidence: extracted.confidence,
    pageCount: 1,
    uploadedAt: new Date().toISOString(),
    processedAt: new Date().toISOString(),
  };
  await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: record }));
  return record;
}

export async function saveErrorDocument(documentId: string, fileName: string, bucket: string, s3Key: string, errorMessage: string): Promise<void> {
  await docClient.send(new PutCommand({
    TableName: TABLE_NAME,
    Item: { documentId, fileName, bucket, s3Key, status: "error", errorMessage, uploadedAt: new Date().toISOString(), processedAt: new Date().toISOString(), rawText: "", keyValuePairs: {}, tables: [], confidence: 0, pageCount: 0 },
  }));
}

export async function getDocument(documentId: string): Promise<DocumentRecord | null> {
  const response = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: { documentId } }));
  return (response.Item as DocumentRecord) ?? null;
}
