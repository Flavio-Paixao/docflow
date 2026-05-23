import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
const S3_BUCKET = import.meta.env.VITE_S3_BUCKET ?? "";
const AWS_REGION = import.meta.env.VITE_AWS_REGION ?? "sa-east-1";

export const api = axios.create({ baseURL: API_URL });

export interface Document {
  documentId: string;
  fileName: string;
  status: "processing" | "processed" | "error";
  confidence: number;
  uploadedAt: string;
  processedAt?: string;
  rawText?: string;
  keyValuePairs?: Record<string, string>;
  tables?: Array<{ rows: string[][] }>;
}

export interface SearchResult {
  documentId: string;
  fileName: string;
  status: string;
  confidence: number;
  uploadedAt: string;
  score: number;
  highlight?: Record<string, string[]>;
}

export async function uploadDocument(file: File): Promise<void> {
  const key = `uploads/${Date.now()}-${file.name}`;
  const url = `https://${S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com/${key}`;
  await axios.put(url, file, { headers: { "Content-Type": file.type } });
}

export async function listDocuments(): Promise<Document[]> {
  const { data } = await api.get("/documents");
  return data.documents;
}

export async function getDocument(id: string): Promise<Document> {
  const { data } = await api.get(`/documents/${id}`);
  return data;
}

export async function searchDocuments(query: string): Promise<SearchResult[]> {
  const { data } = await api.get("/documents/search", { params: { q: query } });
  return data.results;
}
