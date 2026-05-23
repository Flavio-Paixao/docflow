import {
  TextractClient,
  AnalyzeDocumentCommand,
  Block,
  BlockType,
} from "@aws-sdk/client-textract";

const client = new TextractClient({ region: process.env.AWS_REGION ?? "sa-east-1" });

export interface ExtractedData {
  rawText: string;
  keyValuePairs: Record<string, string>;
  tables: TableData[];
  confidence: number;
}

export interface TableData {
  rows: string[][];
}

export async function analyzeDocument(bucket: string, key: string): Promise<ExtractedData> {
  const response = await client.send(new AnalyzeDocumentCommand({
    Document: { S3Object: { Bucket: bucket, Name: key } },
    FeatureTypes: ["FORMS", "TABLES"],
  }));
  const blocks = response.Blocks ?? [];
  return {
    rawText: extractRawText(blocks),
    keyValuePairs: extractKeyValuePairs(blocks),
    tables: extractTables(blocks),
    confidence: calculateAverageConfidence(blocks),
  };
}

function extractRawText(blocks: Block[]): string {
  return blocks.filter((b) => b.BlockType === BlockType.LINE).map((b) => b.Text ?? "").join("\n");
}

function extractKeyValuePairs(blocks: Block[]): Record<string, string> {
  const pairs: Record<string, string> = {};
  const blockMap = new Map<string, Block>();
  blocks.forEach((b) => { if (b.Id) blockMap.set(b.Id, b); });
  blocks
    .filter((b) => b.BlockType === BlockType.KEY_VALUE_SET && b.EntityTypes?.includes("KEY"))
    .forEach((keyBlock) => {
      const keyText = getTextFromBlock(keyBlock, blockMap);
      const valueBlock = findValueBlock(keyBlock, blockMap);
      if (valueBlock) {
        const valueText = getTextFromBlock(valueBlock, blockMap);
        if (keyText && valueText) pairs[keyText.trim()] = valueText.trim();
      }
    });
  return pairs;
}

function extractTables(blocks: Block[]): TableData[] {
  const tables: TableData[] = [];
  const blockMap = new Map<string, Block>();
  blocks.forEach((b) => { if (b.Id) blockMap.set(b.Id, b); });
  blocks.filter((b) => b.BlockType === BlockType.TABLE).forEach((tableBlock) => {
    const rows: Map<number, Map<number, string>> = new Map();
    tableBlock.Relationships?.forEach((rel) => {
      if (rel.Type === "CHILD") {
        rel.Ids?.forEach((cellId) => {
          const cellBlock = blockMap.get(cellId);
          if (cellBlock?.BlockType === BlockType.CELL) {
            const row = cellBlock.RowIndex ?? 0;
            const col = cellBlock.ColumnIndex ?? 0;
            if (!rows.has(row)) rows.set(row, new Map());
            rows.get(row)!.set(col, getTextFromBlock(cellBlock, blockMap));
          }
        });
      }
    });
    const tableRows: string[][] = [];
    rows.forEach((cols) => { const row: string[] = []; cols.forEach((text) => row.push(text)); tableRows.push(row); });
    if (tableRows.length > 0) tables.push({ rows: tableRows });
  });
  return tables;
}

function calculateAverageConfidence(blocks: Block[]): number {
  const wordBlocks = blocks.filter((b) => b.BlockType === BlockType.WORD && b.Confidence != null);
  if (wordBlocks.length === 0) return 0;
  return Math.round(wordBlocks.reduce((sum, b) => sum + (b.Confidence ?? 0), 0) / wordBlocks.length);
}

function getTextFromBlock(block: Block, blockMap: Map<string, Block>): string {
  let text = "";
  block.Relationships?.forEach((rel) => {
    if (rel.Type === "CHILD") rel.Ids?.forEach((id) => {
      const child = blockMap.get(id);
      if (child?.BlockType === BlockType.WORD) text += (child.Text ?? "") + " ";
    });
  });
  return text.trim();
}

function findValueBlock(keyBlock: Block, blockMap: Map<string, Block>): Block | undefined {
  let valueBlock: Block | undefined;
  keyBlock.Relationships?.forEach((rel) => {
    if (rel.Type === "VALUE") rel.Ids?.forEach((id) => { valueBlock = blockMap.get(id); });
  });
  return valueBlock;
}
