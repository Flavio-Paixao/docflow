import { Client } from "@opensearch-project/opensearch";

const INDEX_NAME = "docflow-documents";

function getClient(): Client {
  return new Client({ node: process.env.OPENSEARCH_ENDPOINT ?? "", ssl: { rejectUnauthorized: false } });
}

export async function fullTextSearch(query: string, filters?: { status?: string }, size: number = 10) {
  const client = getClient();
  const must: any[] = [{
    multi_match: {
      query,
      fields: ["rawText^1", "fileName^2", "keyValuePairs.*^1.5"],
      type: "best_fields",
      fuzziness: "AUTO",
    },
  }];
  if (filters?.status) must.push({ term: { status: filters.status } });
  const response = await client.search({
    index: INDEX_NAME,
    body: {
      size,
      query: { bool: { must } },
      highlight: {
        fields: { rawText: { number_of_fragments: 2, fragment_size: 150 }, fileName: {} },
        pre_tags: ["<mark>"],
        post_tags: ["</mark>"],
      },
      sort: [{ _score: "desc" }, { uploadedAt: "desc" }],
    },
  });
  return response.body.hits.hits.map((hit: any) => ({
    documentId: hit._source.documentId,
    fileName: hit._source.fileName,
    status: hit._source.status,
    confidence: hit._source.confidence,
    uploadedAt: hit._source.uploadedAt,
    score: hit._score,
    highlight: hit.highlight,
  }));
}
