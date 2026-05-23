import { S3Event, S3Handler } from "aws-lambda";
import { analyzeDocument } from "./textract";
import { saveDocument, saveErrorDocument } from "./dynamodb";
import { indexDocument } from "./opensearch";
import { randomUUID } from "crypto";

export const handler: S3Handler = async (event: S3Event): Promise<void> => {
  console.log("DocFlow — process-document triggered", JSON.stringify(event, null, 2));

  for (const record of event.Records) {
    const bucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));
    const fileName = key.split("/").pop() ?? key;
    const documentId = randomUUID();

    console.log(`Processing: ${fileName} from ${bucket}/${key}`);

    try {
      const extracted = await analyzeDocument(bucket, key);
      const savedRecord = await saveDocument(documentId, fileName, bucket, key, extracted);
      await indexDocument(savedRecord);
      console.log(`✅ Processed: ${documentId}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`❌ Error processing ${fileName}:`, msg);
      await saveErrorDocument(documentId, fileName, bucket, key, msg).catch(console.error);
    }
  }
};
